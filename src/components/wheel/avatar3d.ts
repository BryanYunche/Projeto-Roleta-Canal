import type { VRM } from "@pixiv/three-vrm";
import type { ExpressaoAvatar, OssoAvatar, PoseAvatar } from "@/lib/avatar/pose";

export const AVATAR_W = 480;
export const AVATAR_H = 560;
const PASSO = 1 / 60;

export type Avatar3d = {
  /** Desenha a pose no instante dado e devolve o canvas transparente. */
  desenhar: (pose: PoseAvatar, tempo: number) => HTMLCanvasElement;
  liberar: () => void;
};

/**
 * Carrega um modelo VRM num canvas WebGL próprio, enquadrado da cintura para cima.
 * Com `fps`, o avatar só é redesenhado nesse ritmo: no render o WebGL roda por software e é a parte lenta.
 */
export async function carregarAvatar3d(url: string, fps = 0): Promise<Avatar3d> {
  const [THREE, { GLTFLoader }, { VRMLoaderPlugin, VRMUtils }] = await Promise.all([
    import("three"),
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("@pixiv/three-vrm"),
  ]);
  // Testa antes de baixar o modelo: sem WebGL, quem chamou mostra o motivo ou usa as imagens.
  const teste = document.createElement("canvas").getContext("webgl2");
  if (!teste) throw new Error("Este navegador está sem WebGL. Abra o estúdio no Chrome ou no Firefox para ver o avatar 3D; o MP4 sai com ele de qualquer forma.");
  teste.getExtension("WEBGL_lose_context")?.loseContext();
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const gltf = await loader.loadAsync(url);
  const vrm = gltf.userData.vrm as VRM | undefined;
  if (!vrm) throw new Error("Esse arquivo não é um modelo VRM.");
  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  VRMUtils.combineSkeletons(gltf.scene);
  VRMUtils.rotateVRM0(vrm); // modelos VRM 0.x olham para trás
  vrm.scene.traverse((objeto) => { objeto.frustumCulled = false; });

  const canvas = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(AVATAR_W, AVATAR_H, false);
  renderer.setClearColor(0x000000, 0);

  const cena = new THREE.Scene();
  cena.add(vrm.scene);
  const luz = new THREE.DirectionalLight(0xffffff, Math.PI * 0.85);
  luz.position.set(0.6, 1.2, 1.6);
  cena.add(luz, new THREE.AmbientLight(0xffffff, 1.1));

  // Enquadramento pela altura da cabeça, para servir em modelos de qualquer tamanho.
  vrm.scene.updateMatrixWorld(true);
  const cabeca = new THREE.Vector3();
  const quadril = new THREE.Vector3();
  vrm.humanoid.getNormalizedBoneNode("head")?.getWorldPosition(cabeca);
  vrm.humanoid.getNormalizedBoneNode("hips")?.getWorldPosition(quadril);
  const tronco = Math.max(0.2, cabeca.y - quadril.y);
  const camera = new THREE.PerspectiveCamera(24, AVATAR_W / AVATAR_H, 0.1, 20);
  const alvoY = cabeca.y - tronco * 0.24;
  camera.position.set(0, alvoY + tronco * 0.08, (tronco * 1.76) / (2 * Math.tan((24 * Math.PI) / 360)));
  camera.lookAt(0, alvoY, 0);

  // Em VRM 0.x o modelo foi girado 180°, então x e z dos ossos normalizados invertem.
  const sinal = vrm.meta?.metaVersion === "0" ? -1 : 1;
  const base = vrm.scene.position.clone();
  let ultimo: number | null = null;
  let quadro: number | null = null;

  function aplicar(pose: PoseAvatar) {
    for (const [osso, [x, y, z]] of Object.entries(pose.ossos) as [OssoAvatar, [number, number, number]][]) {
      // Nos braços e ombros, a pose usa "caído = positivo à esquerda"; no VRM é o contrário.
      const braco = /Arm|Shoulder/.test(osso) ? -1 : 1;
      vrm!.humanoid.getNormalizedBoneNode(osso)?.rotation.set(x * sinal, y * braco, z * sinal * braco);
    }
    for (const [nome, valor] of Object.entries(pose.expressoes) as [ExpressaoAvatar, number][]) {
      const chave = nome === "surprised" && !vrm!.expressionManager?.getExpression("surprised") ? "Surprised" : nome;
      vrm!.expressionManager?.setValue(chave, Math.max(0, Math.min(1, valor)));
    }
    vrm!.scene.position.set(base.x, base.y + pose.corpo.y, base.z + pose.corpo.z);
  }

  return {
    desenhar(pose, tempo) {
      const atual = fps ? Math.floor(tempo * fps + 1e-6) : null;
      if (atual !== null && atual === quadro) return canvas;
      quadro = atual;
      aplicar(pose);
      // Cabelo e roupa andam em passos fixos; um salto no tempo recomeça do repouso.
      const passos = ultimo === null ? -1 : Math.round((tempo - ultimo) / PASSO);
      if (passos < 0 || passos > 30) {
        vrm.update(0);
        vrm.springBoneManager?.reset();
        for (let i = 0; i < 20; i++) vrm.update(PASSO);
        ultimo = tempo;
      } else if (passos > 0) {
        for (let i = 0; i < passos; i++) vrm.update(PASSO);
        ultimo = tempo;
      } else vrm.update(0);
      renderer.render(cena, camera);
      return canvas;
    },
    liberar() {
      VRMUtils.deepDispose(vrm.scene);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
