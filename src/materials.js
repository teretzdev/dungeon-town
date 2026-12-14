import * as THREE from "three";
import {
  metalTexture,
  dirtTexture,
  gritTexture,
  awningTexture,
  plankTexture,
  blacklightTexture,
  circusTexture,
  harlequinTexture,
  clownFaceTexture,
  spookyTexture,
} from "./textures.js";

export function makeMaterials() {
  return {
    // baled car shells: instance colour tints the scrap map
    bale: new THREE.MeshStandardMaterial({
      map: metalTexture(7),
      color: 0xffffff,
      metalness: 0.52,
      roughness: 0.62,
    }),
    // glass, tyres, bumpers, roof ribs
    trim: new THREE.MeshStandardMaterial({
      color: 0x24282b,
      metalness: 0.4,
      roughness: 0.42,
    }),
    ground: new THREE.MeshStandardMaterial({
      map: gritTexture(31, 380),
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.97,
      metalness: 0.04,
    }),
    yard: new THREE.MeshStandardMaterial({
      map: gritTexture(53, 0.3),
      color: 0x7b715e,
      roughness: 0.92,
      metalness: 0.06,
    }),
    scrap: new THREE.MeshStandardMaterial({
      color: 0x50463a,
      metalness: 0.74,
      roughness: 0.7,
      flatShading: true,
    }),
    tire: new THREE.MeshStandardMaterial({
      color: 0x15161a,
      roughness: 0.92,
      metalness: 0.05,
    }),
    drum: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: metalTexture(19),
      metalness: 0.55,
      roughness: 0.66,
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x232b26,
      roughness: 0.62,
      metalness: 0.02,
      envMapIntensity: 0.16,
    }),
    // bridges, catwalks, crane lattice, lintels
    steel: new THREE.MeshStandardMaterial({
      map: metalTexture(23),
      color: 0x767a7c,
      metalness: 0.62,
      roughness: 0.55,
    }),
    // moat banks and the spoil mounds
    dirt: new THREE.MeshStandardMaterial({
      map: gritTexture(71),
      color: 0x6d6250,
      roughness: 0.98,
      metalness: 0.02,
    }),
    // scrap-and-dirt mounds inside the yard
    mound: new THREE.MeshStandardMaterial({
      map: gritTexture(83),
      color: 0x4a4337,
      roughness: 0.93,
      metalness: 0.28,
      flatShading: true,
    }),
    // box trucks and crane machinery, recoloured per vehicle
    paint: new THREE.MeshStandardMaterial({
      map: metalTexture(11),
      color: 0xffffff,
      metalness: 0.38,
      roughness: 0.66,
    }),
    // striped awning canvas over the stalls and the crooked midway
    canvas: new THREE.MeshStandardMaterial({
      map: awningTexture(5),
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    // rough sawn boards: counters, stalls, floors, sign posts
    wood: new THREE.MeshStandardMaterial({
      map: plankTexture(17),
      color: 0xcbb99c,
      roughness: 0.95,
      metalness: 0.02,
    }),
    // candy stripes for the Crooked House walls and the standing tents
    candy: new THREE.MeshStandardMaterial({
      map: circusTexture(13),
      roughness: 0.84,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    // harlequin diamonds: the house floor, the tower and its sign plates
    harlequin: new THREE.MeshStandardMaterial({
      map: harlequinTexture(17),
      roughness: 0.8,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    // gloss paint for the trim, the slide and the clown face, tinted per part
    satin: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.46,
      metalness: 0.06,
    }),
    // chalked and painted boards for the odds wall and the sign plates
    board: new THREE.MeshStandardMaterial({
      color: 0xa89a80,
      roughness: 0.9,
      metalness: 0.03,
    }),
    // funhouse mirrors: polished steel, no image, but it catches the sky
    mirror: new THREE.MeshStandardMaterial({
      color: 0xbcc6c9,
      metalness: 1.0,
      roughness: 0.07,
      envMapIntensity: 2.0,
    }),
    // bare bulbs on the midway strings and the stall lamps
    lamp: new THREE.MeshBasicMaterial({ color: 0xffb066 }),
    // UV paint on board: the funhouse murals stay bright in any light
    blacklight: new THREE.MeshBasicMaterial({
      map: blacklightTexture(9),
      color: 0xffffff,
      side: THREE.DoubleSide,
    }),
    // neon tube colours for the big top door, the tunnel rings and the bridge
    neonPink: new THREE.MeshBasicMaterial({ color: 0xff2fb4 }),
    neonCyan: new THREE.MeshBasicMaterial({ color: 0x2ee6ff }),
    // spooky blacklight boards: a blacklit clown face, and bone on black
    uvFace: new THREE.MeshBasicMaterial({ map: clownFaceTexture(21), side: THREE.DoubleSide }),
    uvSpook: new THREE.MeshBasicMaterial({ map: spookyTexture(23), side: THREE.DoubleSide }),
    // UV paint bought by the tin: the clowns, the drips and the brows
    uvPink: new THREE.MeshBasicMaterial({ color: 0xff3ec8 }),
    uvCyan: new THREE.MeshBasicMaterial({ color: 0x3ef2ff }),
    uvLime: new THREE.MeshBasicMaterial({ color: 0xa6ff3d }),
    uvViolet: new THREE.MeshBasicMaterial({ color: 0x9b5bff }),
    uvOrange: new THREE.MeshBasicMaterial({ color: 0xff9a2e }),
    uvBone: new THREE.MeshBasicMaterial({ color: 0xf3eaff }),
    // the suit of a clown: near black, so only the paint on it glows
    uvDark: new THREE.MeshBasicMaterial({ color: 0x241039 }),
    // the violet tube in a blacklight hood, and the haze under it
    uvLamp: new THREE.MeshBasicMaterial({ color: 0xc79bff }),
    uvGlow: new THREE.MeshBasicMaterial({
      color: 0x8a3cff,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    // tarps, banners and loose cloth
    cloth: new THREE.MeshStandardMaterial({
      color: 0x8a7d64,
      roughness: 0.95,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    // flamethrower jets and pilot flames: unlit colour so they glow in any viewer
    // unlit and additive, so a jet reads as light rather than as a painted cone
    flame: new THREE.MeshBasicMaterial({
      color: 0x832f05,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    flameHot: new THREE.MeshBasicMaterial({
      color: 0xc46a14,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
}
