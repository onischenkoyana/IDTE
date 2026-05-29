import * as THREE from 'three';
import {MindARThree} from 'mindar-face-three';

document.addEventListener("DOMContentLoaded", () => {

    const start = async() => {
        
        const mindarThree = new MindARThree({
            container: document.body,
            uiScanning: "yes",
            uiLoading: "yes",
        });

        const {scene, camera, renderer} = mindarThree;

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambientLight);

        const directLight = new THREE.DirectionalLight(0xffffff, 1);
        directLight.position.set(0, 0, 1);
        scene.add(directLight);

        const textureLoader = new THREE.TextureLoader();
        const texture = textureLoader.load('./face.png');
        const faceMesh = mindarThree.addFaceMesh();
        faceMesh.material.map = texture;
        faceMesh.material.transparent = true;
        faceMesh.material.needsUpdate = true;
        scene.add(faceMesh);
        
        await mindarThree.start();

        renderer.setAnimationLoop(( time ) => {
            renderer.render(scene, camera);
        });
    }

    start();
});