/**
 * Node types for agents, tools, and other components
 */
export enum NodeType {
  AGENT = "agent",
  SUBAGENT = "agent",
  TOOL = "tool",
  MEMORY = "memory",
  MESSAGE = "message",
  OUTPUT = "output",
  GUARDRAIL = "guardrail",
  MIDDLEWARE = "middleware",
  RETRIEVER = "retriever",
  VECTOR = "vector",
  EMBEDDING = "embedding",
  SCORER = "scorer",
  // Workflow step types
  WORKFLOW_STEP = "workflow_step",
  WORKFLOW_AGENT_STEP = "workflow_agent_step",
  WORKFLOW_FUNC_STEP = "workflow_func_step",
  WORKFLOW_TAP_STEP = "workflow_tap_step",
  WORKFLOW_WORKFLOW_STEP = "workflow_workflow_step",
  WORKFLOW_CONDITIONAL_STEP = "workflow_conditional_step",
  WORKFLOW_PARALLEL_ALL_STEP = "workflow_parallel_all_step",
  WORKFLOW_PARALLEL_RACE_STEP = "workflow_parallel_race_step",
  WORKFLOW_SLEEP_STEP = "workflow_sleep_step",
  WORKFLOW_SLEEP_UNTIL_STEP = "workflow_sleep_until_step",
  WORKFLOW_FOREACH_STEP = "workflow_foreach_step",
  WORKFLOW_LOOP_STEP = "workflow_loop_step",
  WORKFLOW_BRANCH_STEP = "workflow_branch_step",
  WORKFLOW_MAP_STEP = "workflow_map_step",
}

/**
 * Standard node ID creation function
 * @param type Node type
 * @param name Main identifier (tool name, agent name, etc.)
 * @param ownerId Owner ID (optional)
 * @returns Standard formatted node ID
 */
export const createNodeId = (type: NodeType, name: string, ownerId?: string): string => {
  if (!ownerId || ownerId === name) {
    return `${type}_${name}`;
  }
  return `${type}_${name}_${ownerId}`;
};

/**
 * Function to extract node type from NodeID
 * @param nodeId Node ID
 * @returns NodeType or null (if type cannot be found)
 */
export const getNodeTypeFromNodeId = (nodeId: string): NodeType | null => {
  const id = nodeId.toLowerCase();
  let match: NodeType | null = null;
  for (const type of Object.values(NodeType)) {
    if ((id === type || id.startsWith(`${type}_`)) && (!match || type.length > match.length)) {
      match = type;
    }
  }
  return match;
};

/**
 * Workflow step types enum
 */
export type WorkflowStepType =
  | "agent"
  | "func"
  | "tap"
  | "workflow"
  | "conditional-when"
  | "parallel-all"
  | "parallel-race"
  | "sleep"
  | "sleep-until"
  | "foreach"
  | "loop"
  | "branch"
  | "map";

// A parallel index carries a marker of its own because a literal stepName or agentId can read
// like one ("parallel_0"). A literal value that starts with either marker is prefixed with the
// literal marker, so the suffix of an ID always parses back to the value it was built from.
// Those markers only mean something in an ID stamped with the v3 format marker after the node
// type: IDs written before it may hold "v3p_1" or "v3l_writer" as a literal value and keep the
// suffix rules they were written under.
const FORMAT_V3 = "v3";
const PARALLEL_INDEX_MARKER = "v3p_";
const LITERAL_MARKER = "v3l_";
const PARALLEL_INDEX_PATTERN = /^v3p_(\d+)$/;
const LEGACY_PARALLEL_PATTERN = /^parallel_\d+$/;

const hasStepMarker = (identifier: string): boolean =>
  identifier.startsWith(PARALLEL_INDEX_MARKER) || identifier.startsWith(LITERAL_MARKER);

const encodeStepIdentifier = (value: string): string =>
  hasStepMarker(value) ? `${LITERAL_MARKER}${value}` : value;

const decodeStepIdentifier = (value: string): string =>
  value.startsWith(LITERAL_MARKER) ? value.slice(LITERAL_MARKER.length) : value;

/**
 * Create a workflow step node ID with consistent pattern
 * @param stepType Type of workflow step
 * @param stepIndex Index of step in workflow
 * @param workflowId Workflow identifier
 * @param options Additional options for node ID generation
 * @returns Consistent workflow step node ID
 */
export const createWorkflowStepNodeId = (
  stepType: WorkflowStepType,
  stepIndex: number,
  workflowId: string,
  options?: {
    agentId?: string;
    parallelIndex?: number;
    stepName?: string;
    stepId?: string;
  },
): string => {
  // Create base node type based on step type
  const nodeType = getWorkflowStepNodeType(stepType);

  // Mark escaped IDs before the step type, outside the user-controlled fields.
  // Existing IDs (including literal percent escapes) retain their original format.
  const escaped = workflowId.includes("_");
  const workflowPart = escaped ? workflowId.replace(/%/g, "%25").replace(/_/g, "%5F") : workflowId;
  const baseIdentifier = `${escaped ? "v2_" : ""}${stepType}_${stepIndex}_${workflowPart}`;
  // The identifier is appended even when it equals the base: createNodeId's owner dedupe would
  // drop it, and an optional identifier that repeats the base is still part of the step.
  // An identifier that carries a suffix marker stamps the ID with the format version, placed
  // before the escape marker and the step type, outside every user-controlled field.
  // An identifier also stamps the ID when its literal value would be misread under the
  // rules for unversioned IDs: a "parallel_<n>" literal on a step type whose unversioned
  // form reads that suffix as a legacy parallel index.
  const needsFormatVersion = (identifier: string): boolean =>
    hasStepMarker(identifier) ||
    (stepType !== "agent" &&
      stepType !== "func" &&
      LEGACY_PARALLEL_PATTERN.test(identifier));
  const withIdentifier = (identifier: string, forceVersion = false): string => {
    const version = forceVersion || needsFormatVersion(identifier) ? `${FORMAT_V3}_` : "";
    return `${nodeType}_${version}${baseIdentifier}_${identifier}`;
  };

  // Unversioned IDs read a stepName only on func steps ("agent" reads it as agentId, and any
  // other step type reads only a legacy "parallel_<n>" index), so on every other step type a
  // step name is preserved only when the ID carries the format version.
  const versionsStepName = stepType !== "agent" && stepType !== "func";

  // Add specific identifiers based on step type and options
  if (stepType === "agent" && options?.agentId) {
    return withIdentifier(encodeStepIdentifier(options.agentId));
  }
  if (options?.parallelIndex !== undefined) {
    return withIdentifier(`${PARALLEL_INDEX_MARKER}${options.parallelIndex}`);
  }
  if (options?.stepName) {
    // ✅ FIXED: stepName can be used for ALL step types (func, conditional-when, etc.)
    return withIdentifier(encodeStepIdentifier(options.stepName), versionsStepName);
  }
  if (options?.stepId) {
    // ❌ stepId should be last fallback only
    return withIdentifier(encodeStepIdentifier(options.stepId));
  }

  return createNodeId(nodeType, baseIdentifier);
};

/**
 * Get NodeType for workflow step type
 * @param stepType Workflow step type
 * @returns Corresponding NodeType
 */
export const getWorkflowStepNodeType = (stepType: WorkflowStepType): NodeType => {
  switch (stepType) {
    case "agent":
      return NodeType.WORKFLOW_AGENT_STEP;
    case "func":
      return NodeType.WORKFLOW_FUNC_STEP;
    case "tap":
      return NodeType.WORKFLOW_TAP_STEP;
    case "workflow":
      return NodeType.WORKFLOW_WORKFLOW_STEP;
    case "conditional-when":
      return NodeType.WORKFLOW_CONDITIONAL_STEP;
    case "parallel-all":
      return NodeType.WORKFLOW_PARALLEL_ALL_STEP;
    case "parallel-race":
      return NodeType.WORKFLOW_PARALLEL_RACE_STEP;
    case "sleep":
      return NodeType.WORKFLOW_SLEEP_STEP;
    case "sleep-until":
      return NodeType.WORKFLOW_SLEEP_UNTIL_STEP;
    case "foreach":
      return NodeType.WORKFLOW_FOREACH_STEP;
    case "loop":
      return NodeType.WORKFLOW_LOOP_STEP;
    case "branch":
      return NodeType.WORKFLOW_BRANCH_STEP;
    case "map":
      return NodeType.WORKFLOW_MAP_STEP;
    default:
      return NodeType.WORKFLOW_STEP;
  }
};

/**
 * Extract workflow step information from node ID
 * @param nodeId Workflow step node ID
 * @returns Extracted workflow step info or null
 */
export const extractWorkflowStepInfo = (
  nodeId: string,
): {
  stepType: WorkflowStepType;
  stepIndex: number;
  workflowId: string;
  agentId?: string;
  parallelIndex?: number;
  stepName?: string;
} | null => {
  const nodeType = getNodeTypeFromNodeId(nodeId);
  if (!nodeType?.startsWith("workflow")) return null;

  const parts = nodeId.slice(nodeType.length + 1).split("_");

  // The format version sits right after the node type. Without it, IDs keep the suffix rules
  // they were written under: the identifier is a literal and only "parallel_" marks an index.
  const versioned = parts[0] === FORMAT_V3;
  if (versioned) parts.shift();

  const escaped = parts[0] === "v2";
  if (escaped) parts.shift();

  // Basic validation
  if (parts.length < 3) return null;

  const [stepType, stepIndex, workflowId, ...rest] = parts;

  const parsedStepIndex = Number.parseInt(stepIndex);
  if (Number.isNaN(parsedStepIndex)) return null;

  const result = {
    stepType: stepType as WorkflowStepType,
    stepIndex: parsedStepIndex,
    workflowId: escaped ? workflowId.replace(/%5F/g, "_").replace(/%25/g, "%") : workflowId,
  };

  // Extract additional identifiers
  if (rest.length > 0) {
    const identifier = rest.join("_");

    if (versioned) {
      const parallelMatch = PARALLEL_INDEX_PATTERN.exec(identifier);

      if (parallelMatch) {
        (result as any).parallelIndex = Number.parseInt(parallelMatch[1], 10);
      } else {
        const value = decodeStepIdentifier(identifier);

        if (stepType === "agent") {
          (result as any).agentId = value;
        } else {
          (result as any).stepName = value;
        }
      }
    } else if (stepType === "agent") {
      (result as any).agentId = identifier;
    } else if (stepType === "func") {
      (result as any).stepName = identifier;
    } else if (identifier.startsWith("parallel_")) {
      // IDs written before parallel indexes had their own marker
      const parallelIndex = Number.parseInt(identifier.replace("parallel_", ""));
      if (!Number.isNaN(parallelIndex)) {
        (result as any).parallelIndex = parallelIndex;
      }
    }
  }

  return result;
};
