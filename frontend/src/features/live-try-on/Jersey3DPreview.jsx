import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import './Jersey3DPreview.css';

export default function Jersey3DPreview({ poseRef, overlayHostRef }) {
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
    const host = overlayHostRef?.current || hostRef.current;
    if (!host) return undefined;
    const followsBody = Boolean(overlayHostRef?.current);

    const scene = new THREE.Scene();
    const camera = followsBody
      ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200)
      : new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, followsBody ? 100 : 5.2);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    if (followsBody) renderer.domElement.className = 'jersey-live-overlay-canvas';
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

    // Build a closed, ring-based torso shell. Each horizontal ring has a
    // width and front-to-back radius, so the garment has real side surfaces.
    const createTorsoGeometry = () => {
      const profile = [
        { y: 0.70, width: 0.39, depth: 0.17 },
        { y: 0.57, width: 0.43, depth: 0.19 },
        { y: 0.34, width: 0.45, depth: 0.205 },
        { y: 0.02, width: 0.46, depth: 0.215 },
        { y: -0.32, width: 0.46, depth: 0.21 },
        { y: -0.62, width: 0.44, depth: 0.19 },
        { y: -0.82, width: 0.42, depth: 0.17 },
      ];
      const radialSegments = 48;
      const vertices = [];
      const uvs = [];
      const indices = [];

      profile.forEach((ring, row) => {
        for (let segment = 0; segment <= radialSegments; segment += 1) {
          const angle = (segment / radialSegments) * Math.PI * 2;
          vertices.push(
            Math.sin(angle) * ring.width,
            ring.y,
            Math.cos(angle) * ring.depth
          );
          uvs.push(segment / radialSegments, row / (profile.length - 1));
        }
      });

      for (let row = 0; row < profile.length - 1; row += 1) {
        for (let segment = 0; segment < radialSegments; segment += 1) {
          const a = row * (radialSegments + 1) + segment;
          const b = a + radialSegments + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      return geometry;
    };

    const fabric = new THREE.MeshStandardMaterial({
      color: 0x0754bd,
      roughness: 0.76,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const body = new THREE.Mesh(createTorsoGeometry(), fabric);
    jersey.add(body);

    const sleeveMaterial = fabric.clone();
    const createSleeve = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.43, 0.66, 0.025);
      const sleeveGeometry = new THREE.CylinderGeometry(0.19, 0.135, 0.76, 28, 8, false);
      sleeveGeometry.computeVertexNormals();
      const sleeve = new THREE.Mesh(sleeveGeometry, sleeveMaterial);
      sleeve.position.set(side * 0.20, -0.27, 0);
      // The sleeve tube rests diagonally outward from the shoulder.
      sleeve.rotation.z = side * 0.62;
      pivot.add(sleeve);
      jersey.add(pivot);
      return pivot;
    };
    // The camera preview is mirrored, so map anatomical left/right after x is flipped.
    const leftSleeve = createSleeve(-1);
    const rightSleeve = createSleeve(1);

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
          // Keep the uploaded PNG as one complete image, but bend its plane
          // to follow the curved front panel rather than floating as a flat card.
          const decalGeometry = new THREE.PlaneGeometry(0.88, 1.42, 40, 56);
          const positions = decalGeometry.attributes.position;
          for (let i = 0; i < positions.count; i += 1) {
            const x = positions.getX(i);
            positions.setZ(i, 0.12 * (1 - (x / 0.44) ** 2));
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
          textureDecal.position.set(0, -0.02, 0.205);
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
    jersey.visible = !followsBody;

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      renderer.setSize(width, height, false);
      if (camera.isOrthographicCamera) {
        camera.left = -width / 2;
        camera.right = width / 2;
        camera.top = height / 2;
        camera.bottom = -height / 2;
      } else {
        camera.aspect = width / height;
      }
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    let frame = 0;
    const render = () => {
      if (followsBody) {
        const pose = poseRef?.current;
        const points = pose?.landmarks;
        const width = host.clientWidth;
        const height = host.clientHeight;
        const valid = points &&
          [11, 12, 23, 24].every((index) => points[index] && (points[index].visibility ?? 1) > 0.45);

        if (valid && width > 0 && height > 0) {
          const sourceWidth = pose.width || width;
          const sourceHeight = pose.height || height;
          const fitScale = Math.min(width / sourceWidth, height / sourceHeight);
          const offsetX = (width - sourceWidth * fitScale) / 2;
          const offsetY = (height - sourceHeight * fitScale) / 2;
          const toPixel = (point) => ({
            x: offsetX + (1 - point.x) * sourceWidth * fitScale,
            y: offsetY + point.y * sourceHeight * fitScale,
          });
          const leftShoulder = toPixel(points[11]);
          const rightShoulder = toPixel(points[12]);
          const leftHip = toPixel(points[23]);
          const rightHip = toPixel(points[24]);
          const leftElbow = points[13] ? toPixel(points[13]) : null;
          const rightElbow = points[14] ? toPixel(points[14]) : null;
          const shoulderCenter = {
            x: (leftShoulder.x + rightShoulder.x) / 2,
            y: (leftShoulder.y + rightShoulder.y) / 2,
          };
          const hipCenter = {
            x: (leftHip.x + rightHip.x) / 2,
            y: (leftHip.y + rightHip.y) / 2,
          };
          const shoulderWidth = Math.hypot(
            rightShoulder.x - leftShoulder.x,
            rightShoulder.y - leftShoulder.y
          );
          const torsoLength = Math.hypot(
            hipCenter.x - shoulderCenter.x,
            hipCenter.y - shoulderCenter.y
          );

          if (shoulderWidth > 12 && torsoLength > 18) {
            const centerX = (shoulderCenter.x + hipCenter.x) / 2;
            const centerY = (shoulderCenter.y + hipCenter.y) / 2;
            const targetPosition = new THREE.Vector3(centerX - width / 2, height / 2 - centerY, 0);
            const targetScale = new THREE.Vector3(
              (shoulderWidth * 1.42) / 1.8,
              (torsoLength * 1.22) / 1.54,
              1
            );
            const shoulderAngle = -Math.atan2(
              rightShoulder.y - leftShoulder.y,
              rightShoulder.x - leftShoulder.x
            );
            const depthDifference = (points[11].z || 0) - (points[12].z || 0);
            const targetYaw = THREE.MathUtils.clamp(depthDifference * 2.2, -0.5, 0.5);

            jersey.visible = true;
            jersey.position.lerp(targetPosition, 0.28);
            jersey.scale.lerp(targetScale, 0.28);
            jersey.rotation.z += (shoulderAngle - jersey.rotation.z) * 0.28;
            jersey.rotation.y += (targetYaw - jersey.rotation.y) * 0.18;

            // Rotate each sleeve around its shoulder using the upper-arm direction.
            // The mesh remains a simple rigid sleeve; this is pose-driven geometry, not cloth simulation.
            const updateSleeve = (pivot, elbow, shoulder, elbowIndex, side) => {
              const elbowVisible = elbow && (points[elbowIndex]?.visibility ?? 1) > 0.4;
              if (!elbowVisible) return;
              // Convert screen coordinates to the 3D overlay's y-up coordinate system.
              const dx = elbow.x - shoulder.x;
              const dy = shoulder.y - elbow.y;
              if (Math.hypot(dx, dy) < 8) return;

              // Compare the upper-arm vector with the sleeve's actual rest direction.
              // Wrap the delta to [-PI, PI] so crossing the horizontal line cannot cause a snap.
              const armAngle = Math.atan2(dy, dx);
              const sleeveBaseAngle = Math.atan2(-0.44, side * 0.38);
              const rawDelta = armAngle - sleeveBaseAngle;
              const wrappedDelta = Math.atan2(Math.sin(rawDelta), Math.cos(rawDelta));

              // A small outward bias prevents the resting sleeves from folding against the torso.
              const targetAngle = wrappedDelta + side * 0.14;
              const angleDelta = Math.atan2(
                Math.sin(targetAngle - pivot.rotation.z),
                Math.cos(targetAngle - pivot.rotation.z)
              );
              pivot.rotation.z += angleDelta * 0.24;
            };
            // MediaPipe 13/14 are anatomical left/right elbows respectively.
            updateSleeve(leftSleeve, leftElbow, leftShoulder, 13, -1);
            updateSleeve(rightSleeve, rightElbow, rightShoulder, 14, 1);
          } else {
            jersey.visible = false;
          }
        } else {
          jersey.visible = false;
        }
      } else if (!dragRef.current.active) {
        jersey.rotation.y += 0.002;
      }

      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    render();

    const onPointerDown = (event) => {
      if (followsBody) return;
      dragRef.current = { active: true, x: event.clientX, rotation: jersey.rotation.y };
      renderer.domElement.setPointerCapture?.(event.pointerId);
    };
    const onPointerMove = (event) => {
      if (followsBody || !dragRef.current.active) return;
      jersey.rotation.y = dragRef.current.rotation + (event.clientX - dragRef.current.x) * 0.009;
    };
    const onPointerUp = () => { dragRef.current.active = false; };

    if (!followsBody) {
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointercancel', onPointerUp);
    }

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      if (!followsBody) {
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      }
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
  }, [textureUrl, poseRef, overlayHostRef]);

  return (
    <section className="try-on-next jersey-model-panel">
      <div className="jersey-model-heading">
        <strong>Mô hình áo 3D cơ sở</strong>
        <span>Prototype</span>
      </div>
      <div className="jersey-model-tracking" role="status">
        Áo 3D hiển thị trực tiếp trên camera và tự căn theo vai, hông khi nhận diện được cơ thể.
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
      <p>Mesh hiện được định vị và co giãn theo vai, hông; đây là bước thử nghiệm bám dáng 2D, chưa mô phỏng vải hoặc che khuất cơ thể chính xác.</p>
    </section>
  );
}
