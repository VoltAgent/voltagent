import {
  NodeType,
  createWorkflowStepNodeId,
  extractWorkflowStepInfo,
  getNodeTypeFromNodeId,
} from "./node-utils";

describe("node-utils", () => {
  it("reads the node type of workflow step IDs", () => {
    const nodeId = createWorkflowStepNodeId("func", 2, "order-flow");

    expect(getNodeTypeFromNodeId(nodeId)).toBe(NodeType.WORKFLOW_FUNC_STEP);
    expect(getNodeTypeFromNodeId("tool_search")).toBe(NodeType.TOOL);
  });

  it("extracts step info from IDs built by createWorkflowStepNodeId", () => {
    expect(extractWorkflowStepInfo(createWorkflowStepNodeId("func", 2, "order-flow"))).toEqual({
      stepType: "func",
      stepIndex: 2,
      workflowId: "order-flow",
    });

    expect(
      extractWorkflowStepInfo(
        createWorkflowStepNodeId("agent", 0, "order-flow", { agentId: "writer" }),
      ),
    ).toEqual({ stepType: "agent", stepIndex: 0, workflowId: "order-flow", agentId: "writer" });

    expect(
      extractWorkflowStepInfo(
        createWorkflowStepNodeId("parallel-all", 3, "order-flow", { parallelIndex: 1 }),
      ),
    ).toEqual({
      stepType: "parallel-all",
      stepIndex: 3,
      workflowId: "order-flow",
      parallelIndex: 1,
    });
  });
});
