const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { z } = require('zod');
const PatternCore = require('../../src/pattern-core');
const { version } = require('../../package.json');

const SOURCE = 'mcp';
const INSTRUMENT_KEYS = PatternCore.INSTRUMENTS.map((i) => i.key);
const SPB_VALUES = PatternCore.DIVISIONS.map((d) => d.spb);

const FORMAT_DOC = `# Tikitaka pattern format

A pattern is a drum groove made of bars. Every bar has the same grid.

- beats: beats per bar (${PatternCore.LIMITS.beats[0]}-${PatternCore.LIMITS.beats[1]}), e.g. 4 for 4/4.
- spb: steps per beat. ${PatternCore.DIVISIONS.map((d) => `${d.spb} = ${d.name}`).join(', ')}.
- bpm: tempo (${PatternCore.LIMITS.bpm[0]}-${PatternCore.LIMITS.bpm[1]}).
- bars: 1-${PatternCore.MAX_BARS} bars. Each bar has "tracks" and an optional "sticking".

Every track and the sticking is a string with exactly beats * spb characters, one per step.
Track characters: "." rest, "x" normal hit, "X" accent, "g" ghost note.
Sticking characters: "." none, "R" right hand, "L" left hand.
Instruments (track keys): ${PatternCore.INSTRUMENTS.map((i) => `${i.key} (${i.name})`).join(', ')}.
Tracks you leave out are silent.

Example, 4/4 rock beat in 16th notes (beats 4, spb 4, 16 steps per bar):
{
  "hihat": "x.x.x.x.x.x.x.x.",
  "snare": "....X.......X...",
  "kick":  "x.......x.x....."
}

Write each song section (intro, verse, chorus...) as its own pattern, e.g. "Song name - Verse".
Before update_pattern, read the pattern with get_pattern and pass its revision.`;

const barSchema = z.object({
  tracks: z.record(z.string(), z.string()).describe(`Instrument key -> step string. Keys: ${INSTRUMENT_KEYS.join(', ')}. Characters: . x X g`),
  sticking: z.string().optional().describe('Optional step string of . R L'),
});

const patternFields = {
  name: z.string().describe('Pattern name, e.g. "Song - Verse"'),
  bpm: z.number().int().describe(`Tempo, ${PatternCore.LIMITS.bpm[0]}-${PatternCore.LIMITS.bpm[1]}`),
  beats: z.number().int().describe(`Beats per bar, ${PatternCore.LIMITS.beats[0]}-${PatternCore.LIMITS.beats[1]}`),
  spb: z.number().int().describe(`Steps per beat: ${SPB_VALUES.join(', ')}`),
  bars: z.array(barSchema).describe('Bars in playing order'),
};

const summary = (p) => ({ id: p.id, name: p.name, bpm: p.bpm, beats: p.beats, spb: p.spb, bars: p.bars.length, revision: p.revision });

function compactPattern(p) {
  return {
    id: p.id, name: p.name, bpm: p.bpm, beats: p.beats, spb: p.spb, revision: p.revision,
    bars: p.bars.map((b) => {
      const tracks = {};
      Object.entries(b.tracks).forEach(([k, v]) => { if (/[^.]/.test(v)) tracks[k] = v; });
      return /[^.]/.test(b.sticking) ? { tracks, sticking: b.sticking } : { tracks };
    }),
  };
}

const ok = (value) => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }] });
const fail = (err) => ({ isError: true, content: [{ type: 'text', text: err.message }] });

async function run(fn) {
  try { return ok(await fn()); } catch (err) { return fail(err); }
}

function createMcpServer({ service, player }) {
  const server = new McpServer({ name: 'tikitaka', version }, { instructions: FORMAT_DOC });

  server.registerResource('pattern-format', 'tikitaka://docs/pattern-format', {
    title: 'Pattern format',
    description: 'How Tikitaka drum patterns are written',
    mimeType: 'text/markdown',
  }, async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'text/markdown', text: FORMAT_DOC }] }));

  server.registerTool('list_patterns', {
    title: 'List patterns',
    description: 'List the drum patterns saved in Tikitaka.',
    inputSchema: {},
  }, () => run(() => service.list().map(summary)));

  server.registerTool('get_pattern', {
    title: 'Get pattern',
    description: 'Get one pattern with all bars. Empty tracks are left out.',
    inputSchema: { id: z.string() },
  }, ({ id }) => run(() => {
    const p = service.get(id);
    if (!p) throw new Error(`Pattern ${id} not found.`);
    return compactPattern(p);
  }));

  server.registerTool('create_pattern', {
    title: 'Create pattern',
    description: 'Create a new drum pattern. See the pattern format in the server instructions.',
    inputSchema: patternFields,
  }, (input) => run(async () => summary(await service.createPattern(input, { source: SOURCE }))));

  server.registerTool('update_pattern', {
    title: 'Update pattern',
    description: 'Change a pattern. Only the given fields change; bars replace all bars. Pass the revision from get_pattern.',
    inputSchema: {
      id: z.string(),
      revision: z.number().int().describe('Revision you last read; the update fails if the pattern changed since'),
      name: patternFields.name.optional(),
      bpm: patternFields.bpm.optional(),
      beats: patternFields.beats.optional(),
      spb: patternFields.spb.optional(),
      bars: patternFields.bars.optional(),
    },
  }, ({ id, revision, ...changes }) => run(async () => summary(await service.updatePattern(id, changes, { source: SOURCE, expectedRevision: revision }))));

  server.registerTool('delete_pattern', {
    title: 'Delete pattern',
    description: 'Delete a pattern permanently.',
    inputSchema: { id: z.string() },
    annotations: { destructiveHint: true },
  }, ({ id }) => run(async () => { await service.remove(id, { source: SOURCE }); return `Deleted ${id}.`; }));

  server.registerTool('play_pattern', {
    title: 'Play pattern',
    description: 'Open the pattern in the Drum Editor and play it.',
    inputSchema: {
      id: z.string(),
      bpm: patternFields.bpm.optional().describe('Play at this tempo instead of the pattern tempo (also saved)'),
      loop: z.boolean().optional().describe('Loop the pattern (default true)'),
    },
  }, ({ id, bpm, loop }) => run(async () => {
    if (!service.get(id)) throw new Error(`Pattern ${id} not found.`);
    return player.play({ id, bpm, loop });
  }));

  server.registerTool('stop_playback', {
    title: 'Stop playback',
    description: 'Stop whatever Tikitaka is playing.',
    inputSchema: {},
  }, () => run(() => player.stop()));

  return server;
}

module.exports = { createMcpServer, FORMAT_DOC };
