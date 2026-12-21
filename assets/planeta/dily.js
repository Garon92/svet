// Sloučí barevné části do jedné sítě. Kabiny téhož typu sdílejí geometrii.
export function model(T, sestav) {
  const body = [], odstiny = [], bod = new T.Vector3(), barva = new T.Color();
  const kvadr = new T.BoxGeometry();
  sestav((rgb, x, y, z, w, h, d, sklon = 0, otoceni = 0) => {
    barva.setHex(rgb);
    const matice = new T.Matrix4().makeRotationFromEuler(new T.Euler(sklon, otoceni, 0, 'YXZ'));
    matice.scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    for (let i = 0; i < kvadr.index.count; i++) {
      bod.fromBufferAttribute(kvadr.attributes.position, kvadr.index.getX(i)).applyMatrix4(matice);
      bod.toArray(body, body.length);
      barva.toArray(odstiny, odstiny.length);
    }
  });
  kvadr.dispose();
  const sit = new T.BufferGeometry();
  sit.setAttribute('position', new T.Float32BufferAttribute(body, 3));
  sit.setAttribute('color', new T.Float32BufferAttribute(odstiny, 3));
  sit.computeVertexNormals();
  return sit;
}
