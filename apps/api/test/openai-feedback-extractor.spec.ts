import { FeedbackExtractionSchema } from '@feedback/contracts';
import { FeedbackExtractorTimeoutError } from '../src/ai/feedback-extractor';
import { OpenAiFeedbackExtractor } from '../src/ai/openai-feedback-extractor';

const config = {
  apiKey: 'test-key-no-network',
  model: 'gpt-6.1-terra',
  timeoutMs: 1000,
};

const extraction = {
  category: 'bug',
  sentiment: 'negative',
  severity: 'high',
  summary: 'PDF upload fails.',
  suggestedAction: 'Investigate the upload issue.',
};

function responseWith(
  text: string,
  status: 'completed' | 'incomplete' = 'completed',
  refused = false,
): Response {
  return new Response(
    JSON.stringify({
      id: 'resp_test',
      object: 'response',
      status,
      model: config.model,
      output: [
        {
          id: 'msg_test',
          type: 'message',
          role: 'assistant',
          status: 'completed',
          content: refused
            ? [{ type: 'refusal', refusal: 'Unable to answer.' }]
            : [{ type: 'output_text', text, annotations: [] }],
        },
      ],
    }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );
}

describe('OpenAI adapter — isolated HTTP transport', () => {
  it('requests strict structured output once and returns untrusted decoded content', async () => {
    const transport = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
      .mockResolvedValue(responseWith(JSON.stringify(extraction)));
    const adapter = new OpenAiFeedbackExtractor(config, transport);

    const text = 'Uploading a PDF crashes the app.';
    const result = await adapter.extract(text);

    expect(FeedbackExtractionSchema.parse(result)).toEqual(extraction);
    expect(transport).toHaveBeenCalledTimes(1);
    const [url, options] = transport.mock.calls[0];
    expect(String(url)).toContain('/v1/responses');

    const payload = JSON.parse(String(options?.body));
    expect(payload).toMatchObject({
      model: config.model,
      store: false,
      input: [{ role: 'user', content: text }],
      text: {
        format: {
          type: 'json_schema',
          name: 'feedback_extraction',
          strict: true,
          schema: {
            additionalProperties: false,
            required: ['category', 'sentiment', 'severity', 'summary', 'suggestedAction'],
          },
        },
      },
    });
    expect(Object.keys(payload.text.format.schema.properties)).toHaveLength(5);
  });

  it('does not accept malformed, incomplete or refused model content', async () => {
    const transport = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
      .mockResolvedValueOnce(responseWith('not valid JSON'))
      .mockResolvedValueOnce(responseWith(JSON.stringify(extraction), 'incomplete'))
      .mockResolvedValueOnce(responseWith('', 'completed', true));
    const adapter = new OpenAiFeedbackExtractor(config, transport);

    for (let index = 0; index < 3; index++) {
      expect(await adapter.extract('A feedback example.')).toBeNull();
    }

    expect(transport).toHaveBeenCalledTimes(3);
  });

  it('cancels the request at the configured deadline without retrying', async () => {
    let aborted = false;
    const transport = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
      .mockImplementation((_url, options) => {
        return new Promise<Response>((_resolve, reject) => {
          const signal = options?.signal;
          if (!signal) {
            reject(new Error('Expected an abort signal'));
            return;
          }

          const onAbort = () => {
            aborted = true;
            reject(new DOMException('Aborted', 'AbortError'));
          };

          if (signal.aborted) onAbort();
          else signal.addEventListener('abort', onAbort, { once: true });
        });
      });
    const adapter = new OpenAiFeedbackExtractor(
      { ...config, timeoutMs: 100 },
      transport,
    );

    await expect(adapter.extract('A feedback example.')).rejects
      .toBeInstanceOf(FeedbackExtractorTimeoutError);
    expect(aborted).toBe(true);
    expect(transport).toHaveBeenCalledTimes(1);
  });

  it('does not retry an upstream HTTP failure', async () => {
    const transport = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
      .mockResolvedValue(
        new Response(JSON.stringify({ error: { message: 'Synthetic outage' } }), {
          status: 503,
          headers: { 'content-type': 'application/json' },
        }),
      );
    const adapter = new OpenAiFeedbackExtractor(config, transport);

    await expect(adapter.extract('A feedback example.')).rejects.toThrow();
    expect(transport).toHaveBeenCalledTimes(1);
  });
});
