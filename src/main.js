// src/main.js
import AFRAME from "aframe";
import "./style.css";

const THREE = AFRAME.THREE; // à utiliser dans vos composants
const PLANT_ZONE_RADIUS = 2.5;

if (!AFRAME.components["streaming-positional-audio"]) {
  AFRAME.registerComponent("streaming-positional-audio", {
    schema: {
      src: { type: "selector" },
      volume: { default: 1 },
      refDistance: { default: 1 },
      rolloffFactor: { default: 1 },
    },

    init() {
      const scene = this.el.sceneEl;
      const audioElement = this.data.src;

      if (!audioElement) {
        console.error("La source audio de la machine est introuvable.");
        return;
      }

      this.audioElement = audioElement;
      this.listener = scene.audioListener || new THREE.AudioListener();
      scene.audioListener = this.listener;

      this.onCameraSetActive = (event) => {
        event.detail.cameraEl.getObject3D("camera").add(this.listener);
      };
      scene.addEventListener("camera-set-active", this.onCameraSetActive);

      if (scene.camera) {
        scene.camera.add(this.listener);
      }

      this.positionalAudio = new THREE.PositionalAudio(this.listener);
      this.positionalAudio.hasPlaybackControl = false;
      this.positionalAudio.setDistanceModel("inverse");
      this.positionalAudio.setRefDistance(this.data.refDistance);
      this.positionalAudio.setRolloffFactor(this.data.rolloffFactor);
      this.positionalAudio.setVolume(this.data.volume);
      this.el.object3D.add(this.positionalAudio);

      this.mediaSource =
        this.listener.context.createMediaElementSource(audioElement);
      this.mediaSource.connect(this.positionalAudio.panner);
    },

    startAudio() {
      return Promise.all([
        this.listener.context.resume(),
        this.audioElement.play(),
      ]);
    },

    remove() {
      this.el.sceneEl.removeEventListener(
        "camera-set-active",
        this.onCameraSetActive
      );
      this.audioElement.pause();
      this.mediaSource.disconnect();
      this.positionalAudio.disconnect();
      this.el.object3D.remove(this.positionalAudio);
    },
  });
}

if (!AFRAME.components["plant-proximity"]) {
  AFRAME.registerComponent("plant-proximity", {
    init() {
      this.cameraPosition = new THREE.Vector3();
      this.hublotPosition = new THREE.Vector3();
      this.cameraDirection = new THREE.Vector3();
      this.hublotForward = new THREE.Vector3();
      this.isInZone = false;
      this.cameraEl = document.querySelector("[camera]");
      this.hublotEl = document.querySelector("#luminous-machine-window");
    },

    tick() {
      if (!this.cameraEl || !this.hublotEl) {
        return;
      }

      this.cameraEl.object3D.getWorldPosition(this.cameraPosition);
      this.hublotEl.object3D.getWorldPosition(this.hublotPosition);
      this.hublotEl.object3D.getWorldDirection(this.hublotForward);
      this.cameraDirection.subVectors(this.cameraPosition, this.hublotPosition);

      const isInFront = this.cameraDirection.dot(this.hublotForward) > 0;
      const isInZone =
        isInFront &&
        this.cameraPosition.distanceTo(this.hublotPosition) <=
          PLANT_ZONE_RADIUS;

      if (isInZone && !this.isInZone) {
        growPlantsFromHublot();
      } else if (!isInZone && this.isInZone) {
        removePlantsFromHublot();
      }

      this.isInZone = isInZone;
    },
  });
}

const plantSpawns = [
  {
    from: "0 1.457 -4.62",
    to: "-0.8 0.65 -4.62",
    rotation: "180 -24 0",
    scale: 0.82,
    delay: 0,
  },
  {
    from: "0 1.457 -4.62",
    to: "-0.4 0.7 -4.62",
    rotation: "180 18 0",
    scale: 0.95,
    delay: 700,
  },
  {
    from: "0 1.457 -4.62",
    to: "0 0.72 -4.62",
    rotation: "180 -8 0",
    scale: 1.05,
    delay: 1400,
  },
  {
    from: "0 1.457 -4.62",
    to: "0.4 0.7 -4.62",
    rotation: "180 22 0",
    scale: 0.95,
    delay: 2100,
  },
  {
    from: "0 1.457 -4.62",
    to: "0.8 0.65 -4.62",
    rotation: "180 -18 0",
    scale: 0.82,
    delay: 2800,
  },
];

let machinePlantIndex = 0;

function addMachinePlant(from, to, rotation, scale) {
  plantSpawns.push({
    from: from.join(" "),
    to: to.join(" "),
    rotation: rotation.join(" "),
    scale,
    delay: (machinePlantIndex % 5) * 700,
  });
  machinePlantIndex += 1;
}

const sideMachineZPositions = [-2.101, -1.405, -0.709, 0.709, 1.405, 2.101];

for (const rowY of [0, 1.014]) {
  for (const z of sideMachineZPositions) {
    for (const side of [-1, 1]) {
      const x = side * 1.72;
      addMachinePlant(
        [x, rowY + 0.95, z],
        [x, rowY + 0.45, z],
        [180, 0, 0],
        0.42
      );
    }
  }
}

for (const rowY of [0, 1.014]) {
  for (const x of [-1.3912, -0.6956, 0, 0.6956, 1.3912]) {
    if (rowY === 1.014 && x === 0) {
      continue;
    }

    addMachinePlant(
      [x, rowY + 0.95, -4.62],
      [x, rowY + 0.45, -4.62],
      [180, 0, 0],
      0.42
    );
  }
}

function growPlantsFromHublot() {
  const scene = document.querySelector("a-scene");
  const hublot = document.querySelector("#luminous-machine-window");

  if (!scene || !hublot || hublot.dataset.plantsSpawned === "true") {
    return;
  }

  hublot.dataset.plantsSpawned = "true";

  for (const plantSpawn of plantSpawns) {
    const plant = document.createElement("a-entity");
    const targetScale = `${plantSpawn.scale} ${plantSpawn.scale} ${plantSpawn.scale}`;

    plant.setAttribute("gltf-model", "#planttombe-glb");
    plant.classList.add("hublot-plant");
    plant.setAttribute("position", plantSpawn.from);
    plant.setAttribute("rotation", plantSpawn.rotation);
    plant.setAttribute("scale", "0.001 0.001 0.001");
    plant.setAttribute(
      "animation__drape",
      `property: position; to: ${plantSpawn.to}; dur: 4500; delay: ${plantSpawn.delay}; easing: easeInOutCubic`
    );
    plant.setAttribute(
      "animation__grow",
      `property: scale; to: ${targetScale}; dur: 4500; delay: ${plantSpawn.delay}; easing: easeInOutCubic`
    );

    scene.appendChild(plant);
  }
}

function removePlantsFromHublot() {
  document.querySelectorAll(".hublot-plant").forEach((plant) => plant.remove());

  const hublot = document.querySelector("#luminous-machine-window");
  if (hublot) {
    hublot.dataset.plantsSpawned = "false";
  }
}

const scene = document.querySelector("a-scene");

if (scene) {
  scene.setAttribute("plant-proximity", "");
}

const entryScreen = document.querySelector("#ecran-entree");
const entryButton = document.querySelector("#btn-entrer");

entryButton?.addEventListener("click", () => {
  const machineSound = document.querySelector("[streaming-positional-audio]")
    ?.components["streaming-positional-audio"];

  if (!machineSound?.audioElement) {
    console.error("Le son spatialisé de la machine n'est pas prêt.");
    return;
  }

  machineSound.startAudio().catch((error) => {
    console.error("Impossible de démarrer le son de la machine.", error);
  });

  entryScreen.style.opacity = "0";
  window.setTimeout(() => entryScreen.remove(), 1000);
});
