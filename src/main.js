// src/main.js
import AFRAME from "aframe";
import "./style.css";

const THREE = AFRAME.THREE; // à utiliser dans vos composants

const plantPositions = [
  { x: -0.8, y: 0.65, z: -4.62, rotation: -24, scale: 0.82, delay: 0 },
  { x: -0.4, y: 0.7, z: -4.62, rotation: 18, scale: 0.95, delay: 180 },
  { x: 0, y: 0.72, z: -4.62, rotation: -8, scale: 1.05, delay: 360 },
  { x: 0.4, y: 0.7, z: -4.62, rotation: 22, scale: 0.95, delay: 540 },
  { x: 0.8, y: 0.65, z: -4.62, rotation: -18, scale: 0.82, delay: 720 },
];

function growPlantsFromHublot() {
  const scene = document.querySelector("a-scene");
  const hublot = document.querySelector("#luminous-machine-window");

  if (!scene || !hublot || hublot.dataset.plantsSpawned === "true") {
    return;
  }

  hublot.dataset.plantsSpawned = "true";

  for (const plantPosition of plantPositions) {
    const plant = document.createElement("a-entity");
    const targetPosition = `${plantPosition.x} ${plantPosition.y} ${plantPosition.z}`;
    const targetScale = `${plantPosition.scale} ${plantPosition.scale} ${plantPosition.scale}`;

    plant.setAttribute("gltf-model", "#planttombe-glb");
    plant.setAttribute("position", "0 1.457 -4.62");
    plant.setAttribute("rotation", `180 ${plantPosition.rotation} 0`);
    plant.setAttribute("scale", "0.001 0.001 0.001");
    plant.setAttribute(
      "animation__drape",
      `property: position; to: ${targetPosition}; dur: 2200; delay: ${plantPosition.delay}; easing: easeOutCubic`
    );
    plant.setAttribute(
      "animation__grow",
      `property: scale; to: ${targetScale}; dur: 2200; delay: ${plantPosition.delay}; easing: easeOutCubic`
    );

    scene.appendChild(plant);
  }
}

const scene = document.querySelector("a-scene");

if (scene) {
  if (scene.hasLoaded) {
    document
      .querySelector("#luminous-machine-window")
      ?.addEventListener("click", growPlantsFromHublot);
  } else {
    scene.addEventListener(
      "loaded",
      () => {
        document
          .querySelector("#luminous-machine-window")
          ?.addEventListener("click", growPlantsFromHublot);
      },
      { once: true }
    );
  }
}
