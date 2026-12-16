import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export default function CharacterViewer({ modelUrl }) {
  const host = useRef(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#17263a");
    const camera = new THREE.PerspectiveCamera(35, el.clientWidth / 270, 0.1, 100);
    camera.position.set(0, 1.3, 4.5);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth, 270);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x53657a, 2));
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 4); scene.add(key);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(2, 48), new THREE.MeshStandardMaterial({color:0x263b50, roughness:0.9}));
    floor.rotation.x = -Math.PI/2; floor.position.y = -1; scene.add(floor);
    let loaded;
    let mixer;
    const clock = new THREE.Clock();
    if (modelUrl) {
      new GLTFLoader().load(modelUrl, gltf => {
        loaded = gltf.scene;
        if (gltf.animations?.length) {
          mixer = new THREE.AnimationMixer(loaded);
          mixer.clipAction(gltf.animations[0]).play();
        }
        const box = new THREE.Box3().setFromObject(loaded);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        loaded.position.sub(center);
        const scale = 2.1 / Math.max(size.x, size.y, size.z, 0.001);
        loaded.scale.setScalar(scale);
        loaded.position.y = -box.min.y * scale - 1;
        scene.add(loaded);
      }, undefined, err => console.error("Could not load character GLB", err));
    } else {
      const group = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({color:0x56cfc3, roughness:0.55});
      const skin = new THREE.MeshStandardMaterial({color:0xf0c7ad, roughness:0.7});
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28,0.65,6,12),mat); body.position.y=-0.1; group.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.32,24,20),skin); head.position.y=0.62; group.add(head);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.34,24,16,0,Math.PI*2,0,Math.PI*0.58),new THREE.MeshStandardMaterial({color:0x303b56})); hair.position.y=0.72; group.add(hair);
      for (const side of [-1,1]) { const arm=new THREE.Mesh(new THREE.CapsuleGeometry(0.09,0.62,4,8),mat); arm.rotation.z=side*1.15; arm.position.set(side*0.52,0.18,0); group.add(arm); const leg=new THREE.Mesh(new THREE.CapsuleGeometry(0.11,0.62,4,8),new THREE.MeshStandardMaterial({color:0x263b5a})); leg.position.set(side*0.16,-0.72,0); group.add(leg); }
      scene.add(group);
    }
    let frame;
    const animate=()=>{frame=requestAnimationFrame(animate); const delta=clock.getDelta(); if(mixer) mixer.update(delta); if(loaded && !mixer) loaded.rotation.y += 0.002; renderer.render(scene,camera);};
    animate();
    const resize=()=>{camera.aspect=el.clientWidth/270;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,270);};
    const observer=new ResizeObserver(resize); observer.observe(el);
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();mixer?.stopAllAction();renderer.dispose();if(renderer.domElement.parentNode===el)el.removeChild(renderer.domElement);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});};
  }, [modelUrl]);
  return <div className="viewer" ref={host}>{!modelUrl && <div className="viewerFallback">Demo mannequin<br/>Add a licensed .glb model to preview</div>}</div>;
}
