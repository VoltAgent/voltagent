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

  it("stamps the format version only on IDs that carry a suffix marker", () => {
    expect(createWorkflowStepNodeId("func", 3, "order-flow", { parallelIndex: 0 })).toBe(
      "workflow_func_step_v3_func_3_order-flow_v3p_0",
    );
    expect(createWorkflowStepNodeId("func", 1, "order-flow", { stepName: "v3p_1" })).toBe(
      "workflow_func_step_v3_func_1_order-flow_v3l_v3p_1",
    );
    expect(createWorkflowStepNodeId("agent", 1, "order_flow", { agentId: "v3l_writer" })).toBe(
      "workflow_agent_step_v3_v2_agent_1_order%5Fflow_v3l_v3l_writer",
    );
    expect(createWorkflowStepNodeId("agent", 0, "order-flow", { agentId: "writer" })).toBe(
      "workflow_agent_step_agent_0_order-flow_writer",
    );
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

  it("round-trips marker-prefixed identifiers for every step shape", () => {
    for (const workflowId of ["order-flow", "order_flow"]) {
      for (const value of ["v3p_1", "v3l_writer", "v3l_v3p_1", "v3_v2_writer", "parallel_0"]) {
        const agent = createWorkflowStepNodeId("agent", 0, workflowId, { agentId: value });
        expect(extractWorkflowStepInfo(agent)).toEqual({
          stepType: "agent",
          stepIndex: 0,
          workflowId,
          agentId: value,
        });
        const func = createWorkflowStepNodeId("func", 1, workflowId, { stepName: value });
        expect(extractWorkflowStepInfo(func)).toEqual({
          stepType: "func",
          stepIndex: 1,
          workflowId,
          stepName: value,
        });
      }
      const stepId = createWorkflowStepNodeId("func", 2, workflowId, { stepId: "v3l_id" });
      expect(extractWorkflowStepInfo(stepId)).toEqual({
        stepType: "func",
        stepIndex: 2,
        workflowId,
        stepName: "v3l_id",
      });
      expect(
        extractWorkflowStepInfo(
          createWorkflowStepNodeId("parallel-race", 4, workflowId, { parallelIndex: 7 }),
        ),
      ).toEqual({ stepType: "parallel-race", stepIndex: 4, workflowId, parallelIndex: 7 });
    }
  });

  it("keeps a legacy ID with a marker-looking identifier literal", () => {
    expect(extractWorkflowStepInfo("workflow_agent_step_agent_0_order-flow_v3p_1")).toEqual({
      stepType: "agent",
      stepIndex: 0,
      workflowId: "order-flow",
      agentId: "v3p_1",
    });
    expect(extractWorkflowStepInfo("workflow_func_step_func_3_order-flow_v3l_writer")).toEqual({
      stepType: "func",
      stepIndex: 3,
      workflowId: "order-flow",
      stepName: "v3l_writer",
    });
    const escaped = "workflow_agent_step_v2_agent_0_order%5Fflow_v3l_writer";
    expect(extractWorkflowStepInfo(escaped)).toEqual({
      stepType: "agent",
      stepIndex: 0,
      workflowId: "order_flow",
      agentId: "v3l_writer",
    });
    expect(
      extractWorkflowStepInfo("workflow_parallel_all_step_parallel-all_3_order-flow_parallel_2"),
    ).toEqual({
      stepType: "parallel-all",
      stepIndex: 3,
      workflowId: "order-flow",
      parallelIndex: 2,
    });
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

  it("stamps the format version when a non-func step name looks like a legacy parallel index", () => {
    expect(
      extractWorkflowStepInfo(
        createWorkflowStepNodeId("parallel-all", 3, "order-flow", { stepName: "parallel_0" }),
      ),
    ).toEqual({
      stepType: "parallel-all",
      stepIndex: 3,
      workflowId: "order-flow",
      stepName: "parallel_0",
    });
    expect(
      extractWorkflowStepInfo(
        createWorkflowStepNodeId("parallel-race", 2, "order-flow", { stepName: "parallel_12" }),
      ),
    ).toEqual({
      stepType: "parallel-race",
      stepIndex: 2,
      workflowId: "order-flow",
      stepName: "parallel_12",
    });
    expect(
      createWorkflowStepNodeId("parallel-all", 3, "order-flow", { stepName: "parallel_0" }),
    ).toBe("workflow_parallel_all_step_v3_parallel-all_3_order-flow_parallel_0");
    expect(
      extractWorkflowStepInfo(
        createWorkflowStepNodeId("parallel-all", 3, "order-flow", { stepId: "parallel_0" }),
      ),
    ).toEqual({
      stepType: "parallel-all",
      stepIndex: 3,
      workflowId: "order-flow",
      stepName: "parallel_0",
    });
  });

  it("round-trips marker-prefixed step names on non-func step types", () => {
    const stepTypes = ["parallel-all", "parallel-race", "tap", "conditional-when"] as const;
    for (const stepType of stepTypes) {
      for (const stepName of ["v3l_writer", "v3p_1", "v3l_v3p_1"]) {
        expect(
          extractWorkflowStepInfo(
            createWorkflowStepNodeId(stepType, 1, "order-flow", { stepName }),
          ),
        ).toEqual({
          stepType,
          stepIndex: 1,
          workflowId: "order-flow",
          stepName,
        });
      }
    }
  });

  it("round-trips plain and parallel-looking step names on non-func step types", () => {
    const stepTypes = [
      "tap",
      "parallel-all",
      "parallel-race",
      "conditional-when",
      "workflow",
      "sleep",
      "sleep-until",
      "foreach",
      "loop",
      "branch",
      "map",
    ] as const;
    for (const workflowId of ["order-flow", "order_flow"]) {
      for (const stepType of stepTypes) {
        for (const stepName of ["writer", "parallel_writer", "parallel_1_draft"]) {
          expect(
            extractWorkflowStepInfo(
              createWorkflowStepNodeId(stepType, 1, workflowId, { stepName }),
            ),
          ).toEqual({
            stepType,
            stepIndex: 1,
            workflowId,
            stepName,
          });
        }
      }
    }
    expect(createWorkflowStepNodeId("tap", 1, "order-flow", { stepName: "writer" })).toBe(
      "workflow_tap_step_v3_tap_1_order-flow_writer",
    );
    expect(
      createWorkflowStepNodeId("parallel-all", 2, "order-flow", { stepName: "parallel_1_draft" }),
    ).toBe("workflow_parallel_all_step_v3_parallel-all_2_order-flow_parallel_1_draft");
  });

  it("keeps parsing legacy unversioned parallel indexes", () => {
    expect(
      extractWorkflowStepInfo("workflow_parallel_all_step_parallel-all_3_order-flow_parallel_0"),
    ).toEqual({
      stepType: "parallel-all",
      stepIndex: 3,
      workflowId: "order-flow",
      parallelIndex: 0,
    });
  });
});
