/**
 * @license
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * @fileoverview Parsed trace data types, and the inputs/outputs of the timeline layout.
 */

import type { Mark } from './marks';
import type { FileLane } from './file-lane';
import type { TeamInfo } from './trace-extensions';

/** Left margin, in px, before the axis origin: room for a trace's first mark. */
export const BASE_OFFSET = 8;

export enum TraceNodeType {
  USER_INPUT = 'user_input',
  THINKING = 'thinking',
  TOOL_CALL = 'tool_call',
  TOOL_DATA = 'tool_data',
  SYSTEM = 'system',
  ERROR = 'error',
  RESPONSE = 'response',
}

/** What a step or node does. Tool nodes get theirs from `classifyTool` (tools.ts). */
export enum ReasoningStepType {
  USER_INPUT = 'USER_INPUT',
  PLANNER_RESPONSE = 'PLANNER_RESPONSE',
  SYSTEM_MESSAGE = 'SYSTEM_MESSAGE',
  VIEW_FILE = 'VIEW_FILE',
  GREP_SEARCH = 'GREP_SEARCH',
  FIND_BY_NAME = 'FIND_BY_NAME',
  LIST_DIRECTORY = 'LIST_DIRECTORY',
  RUN_COMMAND = 'RUN_COMMAND',
  WRITE_TO_FILE = 'WRITE_TO_FILE',
  REPLACE_FILE_CONTENT = 'REPLACE_FILE_CONTENT',
  MULTI_REPLACE_FILE_CONTENT = 'MULTI_REPLACE_FILE_CONTENT',
  DELETE_FILE = 'DELETE_FILE',
  NOTEBOOK_EDIT = 'NOTEBOOK_EDIT',
  READ_URL_CONTENT = 'READ_URL_CONTENT',
  SEARCH_WEB = 'SEARCH_WEB',
  CODE_SEARCH = 'CODE_SEARCH',
  INVOKE_SUBAGENT = 'INVOKE_SUBAGENT',
  /** Sending a message to peer agents (a team member's `message.send` tool). */
  SEND_MESSAGE = 'SEND_MESSAGE',
  /** Reading, waiting for or checking peer messages (`message.receive`). */
  RECEIVE_MESSAGE = 'RECEIVE_MESSAGE',
  GENERIC = 'GENERIC',
}

export interface ReasoningTrace {
  id: string;
  title: string;
  /** Optional carried summary of the trace (from metadata/outcome description or URL). */
  description?: string;
  steps: ReasoningTraceStep[];
  metadata?: Record<string, any>;
  agentColor?: string;
  agents?: { name: string; model?: string; color: string }[];
  date?: string;
  timestamp?: number;
  /** The record's own trace id (what other traces refer to it by). */
  sourceId?: string;
  /** For a subagent trace: the launching trace's id and tool call. */
  parentSourceId?: string;
  parentToolCallId?: string;
  /**
   * Where the harness keeps the agent's own scratch files and plans, as local
   * paths (from `metadata.artifact_dirs`). Writes there are drawn in their own
   * lane instead of the files lane (see `isArtifact` in file-events.ts).
   */
  artifactDirs?: string[];
  /** For a member of a team of peer agents (from `metadata.team`). */
  team?: TeamInfo;
}

import { TokenUsage } from './trace';

/** One trace in the loaded dataset (an item in the trace picker). */
export interface TraceEntry {
  id: string;
  title: string;
  /** Optional carried summary of the trace (from metadata/outcome description or URL). */
  description?: string;
  /** True when the user explicitly renamed this trace in the browser. */
  renamed?: boolean;
  /** Source URL of the trace file. */
  file: string;
  /** Null if the trace failed to load. */
  data: ReasoningTrace | null;
  agents: { name: string; model?: string; color: string }[];
  /** Start date shown in the picker, e.g. "Sep 28". */
  date?: string;
  /** Entry id of the trace that launched this one as a subagent, if it is in the dataset (see agent-groups.ts). */
  parentId?: string;
  /** Tool call in the parent that launched this subagent. */
  parentToolCallId?: string;
  /** Team id shared with its peers, for a member of a team (see agent-groups.ts). */
  teamId?: string;
}

export interface ReasoningTraceStep {
  id: string;
  timestamp?: string;
  completedAt?: string;
  model?: string;
  agentName?: string;
  userIntent?: string;
  stepType?: ReasoningStepType;
  nodes: ReasoningTraceNode[];
  token_usage?: TokenUsage;
  /** Reasoning tokens (a breakdown of output tokens); from `metadata.reasoning_tokens`. */
  reasoningTokens?: number;
  /** On a user step: totals for the turn it opens; from `metadata.turn_token_usage`. */
  turnTokenUsage?: TokenUsage;
  color?: string;
}

export interface ReasoningTraceNode {
  id: string;
  type: TraceNodeType;
  text: string;
  stepType?: ReasoningStepType;
  timestamp?: string;
  completedAt?: string;
  data: any;
  /** Ids of messages to or from other agents sent or received here (from `metadata.agent_messages`). */
  messages?: NodeMessages;
}

export interface NodeMessages {
  sent: string[];
  received: string[];
}


export interface BackboneLine {
  id: string;
  traceId: string;
  path: string;
  stroke: string;
  strokeWidth: number;
  strokeDasharray?: string;
  opacity: number;
}

/** Everything drawn in one trace row. */
export interface TraceLayout {
  id: string;
  title: string;
  /** Optional carried summary shown as the primary row label unless renamed. */
  description?: string;
  /** True when the user explicitly renamed this trace in the browser. */
  renamed?: boolean;
  agentColor: string;
  marks: Mark[];
  backbone: BackboneLine[];
  files: FileLane;
  /** 0 for a top-level trace; 1 for its subagents, 2 for theirs, etc. */
  depth: number;
  /** For a subagent row: the row it hangs under, and the x where it branches off. */
  parent?: { id: string; x: number };
  /**
   * Id of the first row of this row's group (a trace with its subagents, or
   * a team), which shares one axis and moves as one when rows are reordered.
   */
  groupId: string;
  /**
   * "Subagents inline": this row's subagents (at any depth), drawn as bars in
   * one packed lane under its own lanes instead of as rows of their own.
   */
  subagents?: InlineSubagents;
}

/** One subagent in a parent's packed subagents lane. */
export interface InlineSubagentBar {
  /** The subagent's trace (entry) id. */
  id: string;
  title: string;
  color: string;
  /** Its span: first mark to the end of its last. */
  x0: number;
  x1: number;
  /** Where it was launched (the launching call's x in the parent). */
  launchX: number;
  /** Sub-row in the lane: the first one free when it started. */
  row: number;
  /** Its first mark, selected when the bar is clicked. */
  mark?: Mark;
}

export interface InlineSubagents {
  bars: InlineSubagentBar[];
  /** All the subagents' marks (not drawn in the row's lanes), for the side panel and search. */
  marks: Mark[];
  /** Sub-rows in the lane: the most subagents running at once (capped). */
  rows: number;
}

/** Height of one sub-row in a packed subagents lane. */
export const SUBAGENT_ROW_HEIGHT = 7;
/** Most sub-rows a subagents lane grows to; more at once overlap in the last. */
export const MAX_SUBAGENT_ROWS = 6;

/** Height of a packed subagents lane with `rows` sub-rows. */
export function subagentLaneHeight(rows: number): number {
  return rows * SUBAGENT_ROW_HEIGHT + 8;
}

export interface LayoutOutput {
  traces: TraceLayout[];
  contentWidth: number;
  contentHeight: number;
  timeTicks: Array<{ label: string, x: number }>;
}

/**
 * What the x axis measures: elapsed time, cumulative tokens, or sequence (one
 * unit per node, for traces with no timestamps; shown as "Steps").
 */
export type AxisMode = 'time' | 'tokens' | 'sequence';

export interface LayoutParams {
  traces: TraceEntry[];
  selectedTraceIds: Set<string>;
  /** The effective axis: callers resolve an unavailable 'time' to 'sequence' first. */
  yAxisMode: AxisMode;
  showUserWait?: boolean;
  selectedTokenTypes?: Set<string>;
  containerWidth?: number;
  stretch?: boolean;
  /** Draw subagents as bars in their parent's packed subagents lane, not as rows. */
  subagentsInline?: boolean;
  /** "Color by": each trace's color (by entry id), replacing its agents' colors. */
  traceColors?: Map<string, string>;
  /** "Color by" model: each model's color ('' for steps with none), replacing agent colors. */
  modelColors?: Map<string, string>;
}
