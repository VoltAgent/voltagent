// Direct API presets are available even when a models.dev snapshot is stale.
const nativeModels = ["MiniMax-M3.1-Flash", "MiniMax-M4", "MiniMax-M3"];
const gatewayRoutes = {
  openrouter: [
    "minimax/minimax-m3",
    "minimax/minimax-m3.1-flash",
    "minimax/minimax-m3.1-flash:free",
    "minimax/minimax-m4",
  ],
  opencode: ["minimax-m3", "minimax-m3.1-flash-free", "minimax-m4"],
  "opencode-go": ["minimax-m3", "minimax-m3.1-flash", "minimax-m4"],
};

function suggestedModels(providerId, models) {
  if (providerId !== "minimax" && providerId !== "minimax-cn") return models;
  const otherModels = models.filter((id) => !/^MiniMax-M[12](?:[.-]|$)/i.test(id));
  return [...new Set([...nativeModels, ...otherModels])];
}

function isRetiredGatewayTextModel(providerId, modelId, info) {
  if (!Object.hasOwn(gatewayRoutes, providerId)) return false;
  // Restrict only the historical and curated generations; new families come from models.dev.
  if (!/^(?:minimax\/)?minimax-(?:m[1-4](?:[.:-]|$)|01(?:[.:-]|$))/i.test(modelId)) return false;
  if (/embed/i.test(modelId) || /embed/i.test(info?.family ?? "")) return false;
  const output = info?.modalities?.output;
  if (Array.isArray(output) && !output.includes("text")) return false;
  return !gatewayRoutes[providerId].includes(modelId);
}

module.exports = { suggestedModels, isRetiredGatewayTextModel };
