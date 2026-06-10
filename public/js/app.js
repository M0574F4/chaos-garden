(function bootstrapGarden(garden) {
  const canvas = document.querySelector("#stageCanvas");
  const stage = new garden.core.CanvasStage(canvas);
  const visualizationSelect = document.querySelector("#visualizationSelect");
  const context = {
    stage,
    title: document.querySelector("#visualizationTitle"),
    kicker: document.querySelector("#visualizationKicker"),
    name: document.querySelector("#visualizationName"),
    controlMount: document.querySelector("#controlMount"),
    metricMount: document.querySelector("#metricMount"),
  };

  let activeVisualization = null;

  function mountVisualization(id) {
    const entry = garden.registry.find((item) => item.id === id) || garden.registry[0];
    if (!entry) return;

    if (activeVisualization && typeof activeVisualization.unmount === "function") {
      activeVisualization.unmount();
    }

    activeVisualization = entry.create(context);
    activeVisualization.mount();
  }

  visualizationSelect.addEventListener("change", () => {
    mountVisualization(visualizationSelect.value);
  });

  mountVisualization(visualizationSelect.value);
})(window.ChaosGarden);
