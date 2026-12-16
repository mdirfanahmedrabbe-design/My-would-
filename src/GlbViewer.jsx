import React, { useEffect, useRef, useState } from "react";

// Lightweight lazy 3D preview: three.js loads only when a GLB is opened.
export default function GlbViewer({ url, name }) {
  const mountRef = useRef(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let dead = false, renderer, raf;
    (async () => {
      try {
        const THREE = await import("three");
        const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
        if (dead || !mountRef.current) return;
        const el = mountRef.current;
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(el.clientWidth || 320, 300);
        el.appendChild(renderer.domElement);
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(40, (el.clientWidth || 320) / 300, 0.1, 100);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.6));
        const dir = new THREE.DirectionalLight(0xffffff, 1.6); dir.position.set(3, 5, 4); scene.add(dir);
        const gltf = await new GLTFLoader().loadAsync(url);
        if (dead) return;
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        gltf.scene.position.sub(center);
        const pivot = new THREE.Group(); pivot.add(gltf.scene); scene.add(pivot);
        camera.position.set(0, maxDim * 0.15, maxDim * 2.2); camera.lookAt(0, 0, 0);
        let mixer = null;
        if (gltf.animations?.length) { mixer = new THREE.AnimationMixer(gltf.scene); mixer.clipAction(gltf.animations[0]).play(); }
        const clock = new THREE.Clock();
        const tick = () => { if (dead) return; const d = clock.getDelta(); mixer?.update(d); pivot.rotation.y += d * 0.7; renderer.render(scene, camera); raf = requestAnimationFrame(tick); };
        tick();
      } catch (e) { if (!dead) setErr("3D preview খোলা গেল না — ফাইলটা ডাউনলোড করে দেখুন।"); }
    })();
    return () => { dead = true; cancelAnimationFrame(raf); renderer?.dispose?.(); if (mountRef.current) mountRef.current.innerHTML = ""; };
  }, [url]);
  return <div>
    <div ref={mountRef} className="glbStage" aria-label={`${name} 3D preview`} />
    {err && <p className="muted">{err}</p>}
    <div className="buttonRow"><a className="secondary" href={url} target="_blank" rel="noreferrer">GLB ফাইল ডাউনলোড</a></div>
  </div>;
}
