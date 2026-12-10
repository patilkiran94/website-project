import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const isMobile = window.matchMedia("(max-width: 900px)").matches;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!isMobile && !prefersReducedMotion) {
  const canvasHolder = document.getElementById('scene-canvas');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  canvasHolder.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0x404040));
  const light = new THREE.PointLight(0x2979ff, 2, 100);
  light.position.set(5, 5, 5);
  scene.add(light);

  const waypoints = [
    { pos: [0, 0, 5],     shape: new THREE.TorusKnotGeometry(1, 0.3, 100, 16), color: 0x00e5ff },
    { pos: [3, 1, -5],    shape: new THREE.IcosahedronGeometry(1.2, 0),        color: 0x2979ff },
    { pos: [-3, -1, -15], shape: new THREE.OctahedronGeometry(1.3, 0),        color: 0x00e5ff },
    { pos: [2, -2, -25],  shape: new THREE.TorusGeometry(1, 0.4, 16, 60),     color: 0x2979ff },
    { pos: [0, 0, -35],   shape: new THREE.SphereGeometry(1.2, 32, 32),      color: 0x00e5ff },
  ];

  const meshes = waypoints.map(wp => {
    const mat = new THREE.MeshStandardMaterial({ color: wp.color, metalness: 0.5, roughness: 0.3 });
    const mesh = new THREE.Mesh(wp.shape, mat);
    mesh.position.set(...wp.pos);
    scene.add(mesh);
    return mesh;
  });

  camera.position.set(0, 0, 8);
  camera.lookAt(0, 0, 5);

  const cameraPath = waypoints.map(wp => ({ x: wp.pos[0] * 0.3, y: wp.pos[1] * 0.3, z: wp.pos[2] + 6 }));

  ScrollTrigger.create({
    trigger: ".scroll-space",
    start: "top top",
    end: "bottom bottom",
    scrub: 1,
    onUpdate: (self) => {
      const progress = self.progress;
      const segment = progress * (cameraPath.length - 1);
      const i = Math.floor(segment);
      const t = segment - i;
      const a = cameraPath[i];
      const b = cameraPath[Math.min(i + 1, cameraPath.length - 1)];
      camera.position.x = a.x + (b.x - a.x) * t;
      camera.position.y = a.y + (b.y - a.y) * t;
      camera.position.z = a.z + (b.z - a.z) * t;
    }
  });

  function animate() {
    requestAnimationFrame(animate);
    meshes.forEach((m, i) => {
      m.rotation.x += 0.003 + i * 0.001;
      m.rotation.y += 0.005 + i * 0.001;
    });
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
} else {
  // Mobile / reduced-motion fallback: no 3D, no scroll-jacking, plain page
  document.body.classList.add('no-3d');
}

// Fade each content section in/out as it passes through the viewport
document.querySelectorAll('.content-section').forEach(section => {
  gsap.fromTo(section,
    { opacity: 0, y: 40 },
    {
      opacity: 1, y: 0, duration: 0.6,
      scrollTrigger: {
        trigger: section,
        start: "top 75%",
        end: "bottom 25%",
        toggleActions: "play reverse play reverse"
      }
    }
  );
});
