import * as THREE from "three";
import { MindARThree } from "mindar-image-three";
import { CSS3DObject } from "three/addons/renderers/CSS3DRenderer.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

function initializeMediaStream(srcUrl) {
  const code = srcUrl.match(/(?:v=|youtu\.be\/|embed\/)([^&?#]+)/)?.[1];
  const FrameElement = document.createElement("iframe");

  FrameElement.src = `https://www.youtube.com/embed/${code}?enablejsapi=1&autoplay=0`;
  FrameElement.width = "960";
  FrameElement.height = "540";
  FrameElement.allow = "autoplay; fullscreen";
  FrameElement.style.border = "none";

  const dispatch = (method) => {
    FrameElement.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func: method }),
      "*"
    );
  };

  return {
    view: FrameElement,
    resume: () => dispatch("playVideo"),
    suspend: () => dispatch("pauseVideo")
  };
}

window.addEventListener("load", () => {
  const initBtn = document.getElementById("action-trigger");
  const mainStage = document.getElementById("canvas-wrapper");
  const mask = document.getElementById("layer-blocker");

  initBtn.addEventListener("click", async () => {
    mask.style.display = "none";

    const coreEngine = new MindARThree({
      container: mainStage,
      imageTargetSrc: "./targets.mind",
      maxTrack: 2,
      uiScanning: "yes",
      uiLoading: "yes"
    });

    const { scene, cssScene, camera, renderer, cssRenderer } = coreEngine;

    scene.add(new THREE.AmbientLight(0xffffff, 1.0));
    
    const dLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dLight.position.set(1, 2, 3);
    scene.add(dLight);

    const htmlSlot = coreEngine.addCSSAnchor(0);
    const streamInstance = initializeMediaStream("https://youtu.be/KIef5Ni9gEc?si=SFy6M3huoiBBfIcu");

    const spatialHtml = new CSS3DObject(streamInstance.view);
    spatialHtml.scale.set(1, 1, 1);
    htmlSlot.group.add(spatialHtml);

    htmlSlot.onTargetFound = () => streamInstance.resume();
    htmlSlot.onTargetLost = () => streamInstance.suspend();

    const meshSlot = coreEngine.addAnchor(1);
    let entity = null;

    new GLTFLoader().load(
      "./ramona_steam_boat.glb",
      (gltf) => {
        entity = gltf.scene;
        entity.scale.set(0.001, 0.001, 0.001);
        entity.position.set(0, 0, 0);
        meshSlot.group.add(entity);
      },
      undefined,
      (ex) => console.log(ex)
    );

    await coreEngine.start();

    renderer.setAnimationLoop(() => {
      if (entity?.rotation) {
        entity.rotation.y += 0.01;
      }
      renderer.render(scene, camera);
      cssRenderer.render(cssScene, camera);
    });
  });
});