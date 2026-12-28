import {
  NodeType,
  createWorkflowStepNodeId,
  extractWorkflowStepInfo,
  getNodeTypeFromNodeId,
} from "./node-utils";

describe("node-utils", () => {
  it("preserves literal percent escapes in existing IDs", () => {
    const id = "workflow_agent_step_agent_1_order%5F%25_my_agent";
    expect(createWorkflowStepNodeId("agent", 1, "order%5F%25", { agentId: "my_agent" })).toBe(id);
    expect(extractWorkflowStepInfo(id)).toEqual({
      stepType: "agent", stepIndex: 1, workflowId: "order%5F%25", agentId: "my_agent",
    });
  });

  it("keeps workflow delimiters separate from optional identifiers", () => {
    const workflowId = "order_flow%5F%25";
    const agent = createWorkflowStepNodeId("agent", 1, workflowId, { agentId: "my_agent" });
    expect(extractWorkflowStepInfo(agent)).toEqual({
      stepType: "agent", stepIndex: 1, workflowId, agentId: "my_agent",
    });
    const parallel = createWorkflowStepNodeId("parallel-all", 2, workflowId, { parallelIndex: 0 });
    expect(extractWorkflowStepInfo(parallel)).toEqual({
      stepType: "parallel-all", stepIndex: 2, workflowId, parallelIndex: 0,
    });
    expect(extractWorkflowStepInfo(createWorkflowStepNodeId("func", 3, "order_flow"))).toEqual({
      stepType: "func", stepIndex: 3, workflowId: "order_flow",
    });
    expect(extractWorkflowStepInfo("workflow_func_step_v2_func_3")).toBeNull();
  });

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

  it("keeps an optional identifier that repeats the encoded base", () => {
    const agentId = "v2_agent_0_order%5Fflow";
    expect(
      extractWorkflowStepInfo(createWorkflowStepNodeId("agent", 0, "order_flow", { agentId })),
    ).toEqual({ stepType: "agent", stepIndex: 0, workflowId: "order_flow", agentId });

    const stepName = "v2_func_3_order%5Fflow";
    expect(
      extractWorkflowStepInfo(createWorkflowStepNodeId("func", 3, "order_flow", { stepName })),
    ).toEqual({ stepType: "func", stepIndex: 3, workflowId: "order_flow", stepName });

    const stepId = "v2_workflow_1_order%5Fflow";
    expect(createWorkflowStepNodeId("workflow", 1, "order_flow", { stepId })).toBe(
      `workflow_workflow_step_${stepId}_${stepId}`,
    );
  });

  it("keeps a parallel index apart from identifiers that look like one", () => {
    expect(
      extractWorkflowStepInfo(
        createWorkflowStepNodeId("func", 3, "order-flow", { parallelIndex: 0 }),
      ),
    ).toEqual({ stepType: "func", stepIndex: 3, workflowId: "order-flow", parallelIndex: 0 });

    expect(
      extractWorkflowStepInfo(
        createWorkflowStepNodeId("func", 3, "order-flow", { stepName: "parallel_0" }),
      ),
    ).toEqual({
      stepType: "func",
      stepIndex: 3,
      workflowId: "order-flow",
      stepName: "parallel_0",
    });

    expect(
      extractWorkflowStepInfo(
        createWorkflowStepNodeId("agent", 0, "order-flow", { agentId: "parallel_writer" }),
      ),
    ).toEqual({
      stepType: "agent",
      stepIndex: 0,
      workflowId: "order-flow",
      agentId: "parallel_writer",
    });
  });

  it("round-trips identifiers that start with a marker", () => {
    const stepName = "v3p_1";
    const agentId = "v3l_writer";
    expect(
      extractWorkflowStepInfo(createWorkflowStepNodeId("func", 1, "order-flow", { stepName })),
    ).toEqual({ stepType: "func", stepIndex: 1, workflowId: "order-flow", stepName });
    expect(
      extractWorkflowStepInfo(createWorkflowStepNodeId("agent", 1, "order-flow", { agentId })),
    ).toEqual({ stepType: "agent", stepIndex: 1, workflowId: "order-flow", agentId });
  });

  it("still reads IDs written before parallel indexes had a marker", () => {
    expect(
      extractWorkflowStepInfo("workflow_parallel_all_step_parallel-all_3_order-flow_parallel_1"),
    ).toEqual({
      stepType: "parallel-all",
      stepIndex: 3,
      workflowId: "order-flow",
      parallelIndex: 1,
    });
    expect(extractWorkflowStepInfo("workflow_func_step_func_3_order-flow_parallel_0")).toEqual({
      stepType: "func",
      stepIndex: 3,
      workflowId: "order-flow",
      stepName: "parallel_0",
    });
  });
});
