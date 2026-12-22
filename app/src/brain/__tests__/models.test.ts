import { describe, expect, it } from 'vitest';
import { agentModelId, fallbackFor, OASIS_DEFAULT_MODEL, planModel, researchModelId } from '../models';

describe('Oasis model', () => {
  it('uses Claude Haiku 5.5 for every job by default', () => {
    expect(OASIS_DEFAULT_MODEL).toBe('claude-haiku-5-5');
    expect([planModel({}), agentModelId({}), researchModelId({})]).toEqual(['claude-haiku-5-5', 'claude-haiku-5-5', 'claude-haiku-5-5']);
  });
  it('each job can be changed on the server', () => {
    expect(agentModelId({ OASIS_AGENT_MODEL: 'claude-opus-5-5' })).toBe('claude-opus-5-5');
  });
  it('sends no server-side fallback to Haiku (it has none), keeps it for larger models', () => {
    expect(fallbackFor('claude-haiku-5-5')).toEqual({});
    expect(fallbackFor('claude-opus-5-5').fallbacks).toBe('default');
  });
});
