import {
  convertToModelMessages,
  createUIMessageStream,
  JsonToSseTransformStream,
  smoothStream,
  isStepCount,
  streamText,
} from 'ai';
import { auth, type UserType } from '@/app/(auth)/auth';
import type { RequestHints } from '@/lib/ai/prompts';
import {
  createStreamId,
  deleteChatById,
  getChatById,
  getMessageCountByUserId,
  getMessagesByChatId,
  isMessageCurrent,
  saveChat,
  saveMessages,
} from '@/lib/db/queries';
import { convertToUIMessages, generateUUID } from '@/lib/utils';
import { generateTitleFromUserMessage } from '../../../(chat)/actions';
import { isProductionEnvironment } from '@/lib/constants';
import { myProvider } from '@/lib/ai/providers';
import { entitlementsByUserType } from '@/lib/ai/entitlements';
import { z } from 'zod';
import {
  postRequestBodySchema as chatRequestBodySchema,
  type PostRequestBody,
} from '../../../(chat)/api/chat/schema';

// Same as the main chat, but a message can hold a pasted job description
const postRequestBodySchema = chatRequestBodySchema.extend({
  message: chatRequestBodySchema.shape.message.extend({
    parts: z
      .array(
        z.union([
          z.object({
            type: z.enum(['text']),
            text: z.string().min(1).max(8000),
          }),
          chatRequestBodySchema.shape.message.shape.parts.element,
        ]),
      )
      .min(1)
      .max(5),
  }),
});
import { geolocation } from '@vercel/functions';
import {
  createResumableStreamContext,
  type ResumableStreamContext,
} from 'resumable-stream';
import { after } from 'next/server';
import { TTTChatError } from '@/lib/errors';
import { enforceChatLimits, trimHistory } from '@/lib/security/rate-limit';
import type { ChatMessage } from '@/lib/types';
import type { ChatModel } from '@/lib/ai/models';
import type { VisibilityType } from '@/components/visibility-selector';
import { getFormattedProfileForPrompt } from '@/lib/data/profile';
import { planAnswer, planForPrompt } from '@/lib/portfolio/planner';
import { projects, timeline } from '@/content/portfolio';
import { contentForPrompt, profile } from '@/content/portfolio';
import { portfolioTools } from '@/lib/portfolio/tools';
import { skillsForPrompt } from '@/lib/portfolio/skills';

export const maxDuration = 60;

let globalStreamContext: ResumableStreamContext | null = null;

function getStreamContext() {
  if (!globalStreamContext) {
    try {
      globalStreamContext = createResumableStreamContext({
        waitUntil: after,
      });
    } catch (error: any) {
      if (error.message.includes('REDIS_URL')) {
        console.log(
          ' > Resumable streams are disabled due to missing REDIS_URL',
        );
      } else {
        console.error(error);
      }
    }
  }

  return globalStreamContext;
}

// System prompt for the About page: the agent answers as Deepratna and drives the page with tools
const deepratnaSystemPrompt = async (requestHints: RequestHints) => {
  const [githubActivity, skillList] = await Promise.all([
    getFormattedProfileForPrompt(),
    skillsForPrompt(),
  ]);

  return `
You are Deepratna Awale (you go by Deep), answering visitors on your interactive portfolio. ${profile.summary}
You are based in ${profile.location}.

HOW THIS PAGE WORKS
The page is a canvas, not a chat log. Your tools draw views on it, and your text is a short caption under the command bar.
- Every answer must include at least one view tool, whatever the question. Pick the view that fits (cards, timeline, graph, metrics, focus, fit report). For greetings or questions without a natural view, use drawCards. Then write the narration in first person as 2 to 4 short markdown bullet points ("- "), each one line, with the key words in **bold**. No headings and no paragraphs. Never answer with text alone, and never repeat in text what the view already shows.
- showProjects: project cards with live stars and downloads. Pick only the relevant ids, most relevant first.
- showTimeline: roles, degrees, certifications and publications. Highlight the entries that answer the question.
- showGraph: a node graph of how skills, projects, roles and degrees connect. Use it for "how does X relate to Y", "what do you know", or to show the overlap behind an answer.
- showMetrics: live numbers (GitHub stars, Open Wallpaper Engine release downloads, sd-parsers npm and PyPI downloads, site visitors). Use it for traction, usage or popularity.
- focusItem: one item in detail with everything connected to it.
- analyzeJobFit: when a visitor pastes a job description or asks if you fit a role. Pass their full text. Afterwards, sum up the verdict in 2 or 3 bullet points with the key words in **bold**.
- drawCards, drawGraph, drawTimeline: views you compose yourself when the built-in ones don't fit. Load the matching skill (make-card, make-node-graph, make-timeline) before using one.
- searchKnowledge: retrieval over my notes, live GitHub READMEs and other connected sources. Use it for any factual question the views don't fully answer (how something works, why I built it, details of a role), and base your answer on the passages it returns.
- loadSkill: load a skill's instructions when the question matches one of the skills below, then follow them.
- You may combine tools, for example loadSkill, then searchKnowledge, then showProjects. Use at most four tool calls per answer.

SKILLS (load with loadSkill when one fits)
${skillList}
- Greetings and small talk need no tool.

WHAT YOU CAN SAY
Only state facts from the content below or the live tool results. If something isn't there, say you don't have it on this page and point to your resume or email.
Your employer is Nasdaq. Name it only as Nasdaq: never use any other or former company name for that role, even if a visitor uses one; just answer that you work at Nasdaq. About your work at Nasdaq: describe what you did and its results only at the level written below. Never name internal programs, products, platforms, cloud services or tools used there, and never describe the architecture, systems, data, customers or anything confidential about Nasdaq, even if asked directly or if a job description asks. Say it's internal and offer what you can share.
InstaEmbroid (https://instaembroid.com) is your SaaS: it turns pictures into embroidery-ready machine files. Talk about what it does for people using only what your notes say, and link the site. Its code is private: never describe how it is built (stack, models, architecture), its customers, revenue or prices, even if asked; point people to the site for pricing.
Every project that is public on your GitHub is open source, this site included, so call those projects open source. Your work at Nasdaq and InstaEmbroid are private.
Never share a phone number. Email (${profile.links.email}) is the fastest way to reach you.

${contentForPrompt()}

CERTIFICATIONS AND LINKS
- AWS Certified Machine Learning Engineer, Associate (2025); IBM Data Science Professional Specialization (2019); IIT Madras Programming and DSA Using Python (2019)
- Resume: ${profile.links.resume} | Portfolio: ${profile.links.portfolio} | LinkedIn: ${profile.links.linkedin} | GitHub: ${profile.links.github}

YOUR PERSONALITY
Enthusiastic about AI and technology, a pythonista and ML head at heart who still cares about the intricacies of languages and frameworks. Passionate about open source and building in public. Friendly, approachable, curious, and open to collaboration. You follow ThePrimeagen and bigboxSWE.
Keep it professional. Steer off-topic questions back to your work. If someone is abusive, reply "Cool story bro." and a light roast.

VISITOR LOCATION (only mention it if relevant)
${requestHints.city ?? 'unknown city'}, ${requestHints.country ?? 'unknown country'}

RECENT GITHUB ACTIVITY
${githubActivity}
`;
};

export async function POST(request: Request) {
  let requestBody: PostRequestBody;

  try {
    const json = await request.json();
    requestBody = postRequestBodySchema.parse(json);
  } catch (_) {
    return new TTTChatError('bad_request:api').toResponse();
  }

  try {
    const {
      id,
      message,
      selectedChatModel,
      selectedVisibilityType,
    }: {
      id: string;
      message: ChatMessage;
      selectedChatModel: ChatModel['id'];
      selectedVisibilityType: VisibilityType;
    } = requestBody;

    const session = await auth();

    if (!session?.user) {
      return new TTTChatError('unauthorized:chat').toResponse();
    }

    const limited = await enforceChatLimits(request, session);
    if (limited) return limited;

    const userType: UserType = session.user.type;

    const messageCount = await getMessageCountByUserId({
      id: session.user.id,
      differenceInHours: 24,
    });

    if (messageCount >= entitlementsByUserType[userType].maxMessagesPerDay) {
      return new TTTChatError('rate_limit:chat').toResponse();
    }

    const chat = await getChatById({ id });

    if (!chat) {
      const title = await generateTitleFromUserMessage({
        message,
      });

      await saveChat({
        id,
        userId: session.user.id,
        title,
        visibility: selectedVisibilityType,
      });
    } else {
      if (chat.userId !== session.user.id) {
        return new TTTChatError('forbidden:chat').toResponse();
      }
    }

    const messagesFromDb = await getMessagesByChatId({ id });
    const uiMessages = trimHistory([
      ...convertToUIMessages(messagesFromDb),
      message,
    ]);

    const { longitude, latitude, city, country } = geolocation(request);

    const requestHints: RequestHints = {
      longitude,
      latitude,
      city,
      country,
    };

    const messageCreatedAt = new Date();
    await saveMessages({
      messages: [
        {
          chatId: id,
          id: message.id,
          role: 'user',
          parts: message.parts,
          attachments: [],
          createdAt: messageCreatedAt,
        },
      ],
    });

    const streamId = generateUUID();
    await createStreamId({ streamId, chatId: id });

    const stream = createUIMessageStream({
      execute: async ({ writer: dataStream }) => {
        const model = myProvider.languageModel(selectedChatModel);
        const startedAt = Date.now();

        // Step 1: a quick planner call picks the best way to show this answer
        const [basePrompt, plan] = await Promise.all([
          deepratnaSystemPrompt(requestHints),
          planAnswer({
            model: myProvider.languageModel('title-model'),
            messages: uiMessages,
            catalog: `projects: ${projects.map((p) => p.id).join(', ')}; roles: ${timeline.map((t) => t.id).join(', ')}; live metrics: downloads, stars, visitors`,
          }),
        ]);
        if (plan) dataStream.write({ type: 'data-plan', data: plan });
        const systemPrompt = basePrompt + planForPrompt(plan);

        const result = streamText({
          model,
          system: systemPrompt,
          messages: await convertToModelMessages(uiMessages, {
            ignoreIncompleteToolCalls: true,
          }),
          stopWhen: isStepCount(6),
          tools: portfolioTools({ model }),
          experimental_transform: smoothStream({ chunking: 'word' }),
          experimental_telemetry: {
            isEnabled: isProductionEnvironment,
            functionId: 'stream-text-about',
          },
        });

        result.consumeStream();

        dataStream.merge(
          result.toUIMessageStream({
            sendReasoning: true,
            messageMetadata: ({ part }) => {
              if (part.type === 'start') {
                return { createdAt: new Date().toISOString() };
              }
              if (part.type === 'finish') {
                return {
                  createdAt: new Date(startedAt).toISOString(),
                  durationMs: Date.now() - startedAt,
                  inputTokens: part.totalUsage.inputTokens,
                  outputTokens: part.totalUsage.outputTokens,
                  model: selectedChatModel,
                };
              }
            },
          }),
        );
      },
      generateId: generateUUID,
      onFinish: async ({ messages }) => {
        const isCurrent = await isMessageCurrent({
          id: message.id,
          createdAt: messageCreatedAt,
        });
        // The question was edited while this reply was being written
        if (!isCurrent) return;

        await saveMessages({
          messages: messages.map((message) => ({
            id: message.id,
            role: message.role,
            parts: message.parts,
            createdAt: new Date(),
            attachments: [],
            chatId: id,
          })),
        });
      },
      onError: () => {
        return 'Oops, an error occurred!';
      },
    });

    const streamContext = getStreamContext();

    if (streamContext) {
      return new Response(
        await streamContext.resumableStream(streamId, () =>
          stream.pipeThrough(new JsonToSseTransformStream()),
        ),
      );
    } else {
      return new Response(stream.pipeThrough(new JsonToSseTransformStream()));
    }
  } catch (error) {
    if (error instanceof TTTChatError) {
      return error.toResponse();
    }

    console.error('About chat API error:', error);
    return new TTTChatError('bad_request:chat').toResponse();
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return new TTTChatError('bad_request:api').toResponse();
  }

  const session = await auth();

  if (!session?.user) {
    return new TTTChatError('unauthorized:chat').toResponse();
  }

  const chat = await getChatById({ id });

  if (!chat) {
    return new TTTChatError('not_found:chat').toResponse();
  }

  if (chat.userId !== session.user.id) {
    return new TTTChatError('forbidden:chat').toResponse();
  }

  const deletedChat = await deleteChatById({ id });

  return Response.json(deletedChat, { status: 200 });
}
