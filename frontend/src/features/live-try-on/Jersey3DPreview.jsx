import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import './Jersey3DPreview.css';

export default function Jersey3DPreview() {
  const hostRef = useRef(null);
  const dragRef = useRef({ active: false, x: 0, rotation: 0 });
  const [textureUrl, setTextureUrl] = useState('');
  const [textureName, setTextureName] = useState('');
  const [textureError, setTextureError] = useState('');

  function handleTextureChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setTextureError('Chỉ hỗ trợ ảnh PNG, JPG hoặc WebP.');
      event.target.value = '';
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setTextureError('Ảnh tối đa 8 MB để thử nghiệm trên trình duyệt.');
      event.target.value = '';
      return;
    }
    const nextUrl = URL.createObjectURL(file);
    setTextureUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return nextUrl;
    });
    setTextureName(file.name);
    setTextureError('');
  }

  function clearTexture() {
    setTextureUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return '';
    });
    setTextureName('');
    setTextureError('');
  }

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.1, 5.2);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x24334a, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
    keyLight.position.set(-2.5, 3, 4);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x70a8ff, 1.2);
    rimLight.position.set(2, 1, -3);
    scene.add(rimLight);

    const jersey = new THREE.Group();
    scene.add(jersey);

    const outline = new THREE.Shape();
    outline.moveTo(-0.43, 0.72);
    outline.lineTo(-0.72, 0.56);
    outline.lineTo(-0.9, 0.12);
    outline.lineTo(-0.65, -0.02);
    outline.lineTo(-0.48, 0.34);
    outline.lineTo(-0.46, -0.82);
    outline.lineTo(0.46, -0.82);
    outline.lineTo(0.48, 0.34);
    outline.lineTo(0.65, -0.02);
    outline.lineTo(0.9, 0.12);
    outline.lineTo(0.72, 0.56);
    outline.lineTo(0.43, 0.72);
    outline.lineTo(0.25, 0.59);
    outline.lineTo(-0.25, 0.59);
    outline.closePath();

    const neckOpening = new THREE.Path();
    neckOpening.absellipse(0, 0.68, 0.155, 0.12, 0, Math.PI * 2, true, 0);
    outline.holes.push(neckOpening);

    const bodyGeometry = new THREE.ExtrudeGeometry(outline, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      curveSegments: 18,
    });
    bodyGeometry.computeVertexNormals();
    const fabric = new THREE.MeshStandardMaterial({
      color: 0x0754bd,
      roughness: 0.76,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const body = new THREE.Mesh(bodyGeometry, fabric);
    jersey.add(body);

    let uploadedTexture;
    let textureDecal;
    let textureLoadActive = true;
    if (textureUrl) {
      new THREE.TextureLoader().load(
        textureUrl,
        (texture) => {
          if (!textureLoadActive) {
            texture.dispose();
            return;
          }
          uploadedTexture = texture;
          uploadedTexture.colorSpace = THREE.SRGBColorSpace;
          uploadedTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
          const decalGeometry = new THREE.PlaneGeometry(1.52, 1.55, 32, 32);
          const positions = decalGeometry.attributes.position;
          for (let i = 0; i < positions.count; i += 1) {
            const x = positions.getX(i);
            positions.setZ(i, 0.045 * (1 - (x / 0.76) ** 2));
          }
          decalGeometry.computeVertexNormals();
          const decalMaterial = new THREE.MeshBasicMaterial({
            map: uploadedTexture,
            transparent: true,
            alphaTest: 0.025,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          textureDecal = new THREE.Mesh(decalGeometry, decalMaterial);
          textureDecal.position.set(0, -0.02, 0.215);
          textureDecal.renderOrder = 2;
          jersey.add(textureDecal);
        },
        undefined,
        () => {
          if (textureLoadActive) setTextureError('Không thể đọc ảnh. Hãy thử một file PNG khác.');
        }
      );
    }

    const trimMaterial = new THREE.MeshStandardMaterial({ color: 0xe8f1ff, roughness: 0.55 });
    const darkTrim = new THREE.MeshStandardMaterial({ color: 0x062e70, roughness: 0.72 });

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.027, 10, 48), trimMaterial);
    collar.position.set(0, 0.68, 0.19);
    jersey.add(collar);

    [-0.31, -0.2, 0.2, 0.31].forEach((x) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.22, 0.018), trimMaterial);
      stripe.position.set(x, 0.48, 0.17);
      stripe.rotation.z = x < 0 ? -0.28 : 0.28;
      jersey.add(stripe);
    });

    const chestBand = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.018, 0.018), darkTrim);
    chestBand.position.set(0, 0.17, 0.174);
    jersey.add(chestBand);

    const crestShape = new THREE.Shape();
    crestShape.moveTo(-0.09, 0.08);
    crestShape.lineTo(0.09, 0.08);
    crestShape.lineTo(0.075, -0.06);
    crestShape.lineTo(0, -0.13);
    crestShape.lineTo(-0.075, -0.06);
    crestShape.closePath();
    const crest = new THREE.Mesh(
      new THREE.ShapeGeometry(crestShape),
      new THREE.MeshStandardMaterial({ color: 0xf5f8ff, roughness: 0.7, side: THREE.DoubleSide })
    );
    crest.position.set(-0.25, 0.34, 0.19);
    jersey.add(crest);

    const sponsor = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.055, 0.018),
      new THREE.MeshStandardMaterial({ color: 0xd9e8ff, roughness: 0.8 })
    );
    sponsor.position.set(0.06, -0.12, 0.18);
    jersey.add(sponsor);

    jersey.position.y = -0.02;
    jersey.rotation.y = -0.12;

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    let frame = 0;
    const render = () => {
      if (!dragRef.current.active) jersey.rotation.y += 0.002;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    render();

    const onPointerDown = (event) => {
      dragRef.current = { active: true, x: event.clientX, rotation: jersey.rotation.y };
      renderer.domElement.setPointerCapture?.(event.pointerId);
    };
    const onPointerMove = (event) => {
      if (!dragRef.current.active) return;
      jersey.rotation.y = dragRef.current.rotation + (event.clientX - dragRef.current.x) * 0.009;
    };
    const onPointerUp = () => { dragRef.current.active = false; };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      textureLoadActive = false;
      if (uploadedTexture) uploadedTexture.dispose();
      if (textureDecal) {
        textureDecal.geometry.dispose();
        textureDecal.material.dispose();
      }
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [textureUrl]);

  return (
    <section className="try-on-next jersey-model-panel">
      <div className="jersey-model-heading">
        <strong>Mô hình áo 3D cơ sở</strong>
        <span>Prototype</span>
      </div>
      <div className="jersey-model-stage" ref={hostRef} aria-label="Mô hình áo bóng đá 3D có thể xoay">
        <span className="jersey-model-hint">Kéo ngang để xoay áo</span>
      </div>
      <div className="jersey-texture-controls">
        <label className="jersey-texture-upload">
          <span>Chọn ảnh áo (PNG nền trong suốt)</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleTextureChange} />
        </label>
        {textureName && (
          <div className="jersey-texture-selected">
            <span title={textureName}>{textureName}</span>
            <button type="button" onClick={clearTexture}>Gỡ ảnh</button>
          </div>
        )}
        {textureError && <p className="jersey-texture-error" role="alert">{textureError}</p>}
      </div>
      <p>Ảnh được áp như lớp phủ cong ở mặt trước mesh để kiểm tra bố cục. Đây chưa phải UV texture may đo chuẩn trên toàn bộ áo.</p>
    </section>
  );
}
