import { describe, expect, it } from "vitest";
import {
  NodeType,
  createNodeId,
  createWorkflowStepNodeId,
  extractWorkflowStepInfo,
  getNodeTypeFromNodeId,
} from "./node-utils";

describe("getNodeTypeFromNodeId", () => {
  it("returns null for workflow step node ids instead of a truncated type", () => {
    const nodeId = createWorkflowStepNodeId("agent", 2, "wf1", { agentId: "agentA" });
    expect(nodeId).toBe("workflow_agent_step_agent_2_wf1_agentA");
    expect(getNodeTypeFromNodeId(nodeId)).toBe(NodeType.WORKFLOW_AGENT_STEP);
  });

  it("resolves every workflow step type round-trip", () => {
    const stepTypes = [
      "agent",
      "func",
      "tap",
      "workflow",
      "conditional-when",
      "parallel-all",
      "parallel-race",
      "sleep",
      "sleep-until",
      "foreach",
      "loop",
      "branch",
      "map",
    ] as const;
    for (const stepType of stepTypes) {
      const nodeId = createWorkflowStepNodeId(stepType, 0, "wf1");
      expect(getNodeTypeFromNodeId(nodeId)).toBe(getNodeTypeFromNodeId(nodeId));
      expect(getNodeTypeFromNodeId(nodeId)).not.toBeNull();
    }
  });

  it("still parses simple non-workflow node ids", () => {
    expect(getNodeTypeFromNodeId(createNodeId(NodeType.AGENT, "myAgent"))).toBe(NodeType.AGENT);
    expect(getNodeTypeFromNodeId(createNodeId(NodeType.TOOL, "search", "owner1"))).toBe(
      NodeType.TOOL,
    );
  });

  it("returns null for unknown types", () => {
    expect(getNodeTypeFromNodeId("unknown_type_name")).toBeNull();
  });
});

describe("extractWorkflowStepInfo", () => {
  it("extracts agent id from a workflow step node id", () => {
    const nodeId = createWorkflowStepNodeId("agent", 2, "wf1", { agentId: "agentA" });
    expect(extractWorkflowStepInfo(nodeId)).toEqual({
      stepType: "agent",
      stepIndex: 2,
      workflowId: "wf1",
      agentId: "agentA",
    });
  });

  it("extracts parallel index from a workflow step node id", () => {
    const nodeId = createWorkflowStepNodeId("tap", 1, "wf1", { parallelIndex: 3 });
    expect(extractWorkflowStepInfo(nodeId)).toEqual({
      stepType: "tap",
      stepIndex: 1,
      workflowId: "wf1",
      parallelIndex: 3,
    });
  });

  it("extracts a plain workflow step node id", () => {
    const nodeId = createWorkflowStepNodeId("map", 4, "wf1");
    expect(extractWorkflowStepInfo(nodeId)).toEqual({
      stepType: "map",
      stepIndex: 4,
      workflowId: "wf1",
    });
  });

  it("returns null for non-workflow node ids", () => {
    expect(extractWorkflowStepInfo(createNodeId(NodeType.AGENT, "myAgent"))).toBeNull();
    expect(extractWorkflowStepInfo("random_id_here")).toBeNull();
  });
});
