import * as THREE from 'three';
import { LightingSettings, SceneNode, StudioProject } from '../types/studio';

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hexToRgbFloat(hex: string): [number, number, number] {
  const clean = (hex || '#a3a2a5').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0.64, 0.63, 0.65];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function materialToEnum(mat: string): number {
  const map: Record<string, number> = {
    Plastic: 256,
    SmoothPlastic: 272,
    Neon: 288,
    Wood: 512,
    WoodPlanks: 528,
    Granite: 832,
    Concrete: 816,
    Brick: 848,
    Cobblestone: 864,
    Slate: 800,
    Metal: 1088,
    DiamondPlate: 1056,
    Grass: 1280,
    Sand: 1296,
    Fabric: 1312,
    Ice: 1536,
    Glass: 1568,
    Water: 2048,
  };
  return map[mat] ?? 256;
}

function nodeToRbxlx(node: SceneNode, allNodes: SceneNode[], indent = '    '): string {
  const children = allNodes.filter((n) => n.parentId === node.id);
  const ref = `RBX_${node.id.replace(/[^a-zA-Z0-9_]/g, '')}`;
  const [r, g, b] = hexToRgbFloat(node.color);
  const [px, py, pz] = node.position;
  const [sx, sy, sz] = node.size;
  const [rx, ry, rz] = node.rotation.map((d) => (d * Math.PI) / 180);

  // Simple YXZ rotation matrix for CFrame
  const e = new THREE.Euler(rx, ry, rz, 'YXZ');
  const m = new THREE.Matrix4().makeRotationFromEuler(e).elements;

  let props = `${indent}  <Properties>\n`;
  props += `${indent}    <string name="Name">${escapeXml(node.name)}</string>\n`;

  if (node.className === 'Part' || node.className === 'WedgePart' || node.className === 'SpawnLocation') {
    props += `${indent}    <bool name="Anchored">${node.anchored}</bool>\n`;
    props += `${indent}    <bool name="CanCollide">${node.canCollide}</bool>\n`;
    props += `${indent}    <bool name="CastShadow">${node.castShadow}</bool>\n`;
    props += `${indent}    <bool name="Locked">${node.locked}</bool>\n`;
    props += `${indent}    <float name="Reflectance">${node.reflectance.toFixed(3)}</float>\n`;
    props += `${indent}    <float name="Transparency">${node.transparency.toFixed(3)}</float>\n`;
    props += `${indent}    <token name="Material">${materialToEnum(node.material)}</token>\n`;
    props += `${indent}    <Color3 name="Color"><R>${r.toFixed(4)}</R><G>${g.toFixed(4)}</G><B>${b.toFixed(4)}</B></Color3>\n`;
    props += `${indent}    <Vector3 name="size"><X>${sx.toFixed(3)}</X><Y>${sy.toFixed(3)}</Y><Z>${sz.toFixed(3)}</Z></Vector3>\n`;
    props += `${indent}    <CoordinateFrame name="CFrame">
${indent}      <X>${px.toFixed(3)}</X><Y>${py.toFixed(3)}</Y><Z>${pz.toFixed(3)}</Z>
${indent}      <R00>${m[0].toFixed(4)}</R00><R01>${m[4].toFixed(4)}</R01><R02>${m[8].toFixed(4)}</R02>
${indent}      <R10>${m[1].toFixed(4)}</R10><R11>${m[5].toFixed(4)}</R11><R12>${m[9].toFixed(4)}</R12>
${indent}      <R20>${m[2].toFixed(4)}</R20><R21>${m[6].toFixed(4)}</R21><R22>${m[10].toFixed(4)}</R22>
${indent}    </CoordinateFrame>\n`;
  } else if (node.className === 'Script' || node.className === 'LocalScript') {
    props += `${indent}    <bool name="Disabled">${node.enabled === false}</bool>\n`;
    props += `${indent}    <ProtectedString name="Source"><![CDATA[${node.source || '-- Script criado no BloxForge Studio\n'}]]></ProtectedString>\n`;
  } else if (node.className === 'PointLight' || node.className === 'SpotLight') {
    const [lr, lg, lb] = hexToRgbFloat(node.lightColor || '#ffe8a8');
    props += `${indent}    <float name="Brightness">${(node.lightBrightness ?? 2).toFixed(2)}</float>\n`;
    props += `${indent}    <float name="Range">${(node.lightRange ?? 24).toFixed(2)}</float>\n`;
    props += `${indent}    <Color3 name="Color"><R>${lr.toFixed(4)}</R><G>${lg.toFixed(4)}</G><B>${lb.toFixed(4)}</B></Color3>\n`;
  } else if (node.className === 'TextLabel' || node.className === 'TextButton') {
    props += `${indent}    <string name="Text">${escapeXml(node.guiText || node.name)}</string>\n`;
  }

  props += `${indent}  </Properties>\n`;

  let extraXml = '';
  if (node.robloxAssetId && (node.className === 'Model' || node.className === 'Tool')) {
    const safeName = escapeXml(node.name);
    const luaSafeName = node.name.replace(/[\r\n\\"]/g, ' ').replace(/\]\]>/g, '] ]>').slice(0, 80);
    const safeAssetId = Number.isInteger(node.robloxAssetId) ? node.robloxAssetId : 0;
    const loaderSource = `-- Modelo oficial da Loja do Criador do Roblox: ${luaSafeName}
-- AssetId: ${safeAssetId} (https://create.roblox.com/store/asset/${safeAssetId})
local InsertService = game:GetService("InsertService")
local ok, asset = pcall(function()
  return InsertService:LoadAsset(${safeAssetId})
end)
if ok and asset then
  local item = asset:GetChildren()[1]
  if item then
    item.Parent = workspace
    item.Name = "${luaSafeName}"
    if item:IsA("Model") then
      item:PivotTo(CFrame.new(${px.toFixed(2)}, ${py.toFixed(2)}, ${pz.toFixed(2)}) * CFrame.Angles(math.rad(${node.rotation[0].toFixed(1)}), math.rad(${node.rotation[1].toFixed(1)}), math.rad(${node.rotation[2].toFixed(1)})))
    elseif item:IsA("BasePart") then
      item.CFrame = CFrame.new(${px.toFixed(2)}, ${py.toFixed(2)}, ${pz.toFixed(2)}) * CFrame.Angles(math.rad(${node.rotation[0].toFixed(1)}), math.rad(${node.rotation[1].toFixed(1)}), math.rad(${node.rotation[2].toFixed(1)}))
    end
  end
  asset:Destroy()
else
  warn("Não foi possível carregar AssetId ${safeAssetId} para ${luaSafeName}:", asset)
end
`;
    extraXml = `${indent}  <Item class="Script" referent="${ref}_Loader">
${indent}    <Properties>
${indent}      <string name="Name">Carregar_${safeName.replace(/[^a-zA-Z0-9_]/g, '_')}</string>
${indent}      <bool name="Disabled">false</bool>
${indent}      <ProtectedString name="Source"><![CDATA[${loaderSource}]]></ProtectedString>
${indent}    </Properties>
${indent}  </Item>\n`;
  }

  const childXml = children.map((c) => nodeToRbxlx(c, allNodes, indent + '  ')).join('');
  return `${indent}<Item class="${escapeXml(node.className)}" referent="${ref}">\n${props}${extraXml}${childXml}${indent}</Item>\n`;
}

export function exportProjectToRbxlx(
  projectName: string,
  nodes: SceneNode[],
  lighting: LightingSettings,
): string {
  const roots = nodes.filter((n) => n.parentId === null);
  const [ar, ag, ab] = hexToRgbFloat(lighting.ambientColor);
  const [fr, fg, fb] = hexToRgbFloat(lighting.fogColor);

  const itemsXml = roots
    .map((root) => {
      if (root.className === 'Lighting') {
        const children = nodes.filter((n) => n.parentId === root.id);
        return `  <Item class="Lighting" referent="RBX_Lighting">
    <Properties>
      <string name="Name">Lighting</string>
      <float name="Brightness">${lighting.brightness.toFixed(2)}</float>
      <float name="ClockTime">${lighting.clockTime.toFixed(2)}</float>
      <bool name="GlobalShadows">${lighting.globalShadows}</bool>
      <float name="FogStart">${lighting.fogStart.toFixed(1)}</float>
      <float name="FogEnd">${lighting.fogEnd.toFixed(1)}</float>
      <Color3 name="Ambient"><R>${ar.toFixed(4)}</R><G>${ag.toFixed(4)}</G><B>${ab.toFixed(4)}</B></Color3>
      <Color3 name="FogColor"><R>${fr.toFixed(4)}</R><G>${fg.toFixed(4)}</G><B>${fb.toFixed(4)}</B></Color3>
    </Properties>
${children.map((c) => nodeToRbxlx(c, nodes, '    ')).join('')}  </Item>\n`;
      }
      return nodeToRbxlx(root, nodes, '  ');
    })
    .join('');

  return `<?xml version="1.0" encoding="utf-8"?>
<!-- Exportado pelo BloxForge Studio: ${escapeXml(projectName)} -->
<!-- Abra este arquivo diretamente no Roblox Studio oficial (Arquivo > Abrir do Arquivo) -->
<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">
  <Meta name="ExplicitAutoJoints">true</Meta>
${itemsXml}</roblox>`;
}

export function exportNodesToObj(nodes: SceneNode[]): string {
  const lines: string[] = [
    '# Exportado pelo BloxForge Studio (formato Wavefront OBJ)',
    '# Compatível com Roblox Studio (Importar 3D) e Blender',
    '',
  ];
  let vertexOffset = 1;
  const parts = nodes.filter(
    (n) =>
      n.className === 'Part' ||
      n.className === 'WedgePart' ||
      n.className === 'SpawnLocation' ||
      n.className === 'Model',
  );

  for (const part of parts) {
    lines.push(`o ${part.name.replace(/\s+/g, '_')}`);
    const [px, py, pz] = part.position;
    const [sx, sy, sz] = part.size;
    const hx = sx / 2;
    const hy = sy / 2;
    const hz = sz / 2;

    const e = new THREE.Euler(
      THREE.MathUtils.degToRad(part.rotation[0]),
      THREE.MathUtils.degToRad(part.rotation[1]),
      THREE.MathUtils.degToRad(part.rotation[2]),
      'YXZ',
    );
    const verts: [number, number, number][] = [
      [-hx, -hy, hz],
      [hx, -hy, hz],
      [hx, hy, hz],
      [-hx, hy, hz],
      [-hx, -hy, -hz],
      [hx, -hy, -hz],
      [hx, hy, -hz],
      [-hx, hy, -hz],
    ];
    for (const [vx, vy, vz] of verts) {
      const vec = new THREE.Vector3(vx, vy, vz).applyEuler(e);
      lines.push(`v ${(vec.x + px).toFixed(4)} ${(vec.y + py).toFixed(4)} ${(vec.z + pz).toFixed(4)}`);
    }
    const o = vertexOffset;
    lines.push(`f ${o} ${o + 1} ${o + 2} ${o + 3}`);
    lines.push(`f ${o + 5} ${o + 4} ${o + 7} ${o + 6}`);
    lines.push(`f ${o + 4} ${o} ${o + 3} ${o + 7}`);
    lines.push(`f ${o + 1} ${o + 5} ${o + 6} ${o + 2}`);
    lines.push(`f ${o + 3} ${o + 2} ${o + 6} ${o + 7}`);
    lines.push(`f ${o + 4} ${o + 5} ${o + 1} ${o}`);
    lines.push('');
    vertexOffset += 8;
  }

  return lines.join('\n');
}

export function exportScriptsToLua(nodes: SceneNode[]): string {
  const scripts = nodes.filter((n) => n.className === 'Script' || n.className === 'LocalScript');
  if (scripts.length === 0) {
    return '-- Nenhum script encontrado neste projeto.\nprint("Olá do BloxForge Studio!")\n';
  }
  return scripts
    .map(
      (s) =>
        `-- ==========================================\n-- ${s.className}: ${s.name}\n-- ==========================================\n${s.source || ''}\n`,
    )
    .join('\n');
}

export function downloadTextFile(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function serializeProject(project: StudioProject): string {
  return JSON.stringify(project, null, 2);
}
