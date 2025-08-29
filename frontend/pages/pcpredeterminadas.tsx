import { useEffect, useState } from 'react';
import axios from 'axios';

interface PCItem {
  nombre: string;
  precio: number;
}
interface PCBuild {
  id: number;
  nombre: string;
  etiquetas: string[];
  programas: string[];
  componentes: PCItem[];
  precioTotal: number;
}

export default function PCPredeterminadas() {
  const [pcs, setPcs] = useState<PCBuild[]>([]);
  const [nombre, setNombre] = useState('');
  const [etiquetas, setEtiquetas] = useState('');
  const [programas, setProgramas] = useState('');
  const [componentes, setComponentes] = useState<PCItem[]>([]);
  const [nuevoItem, setNuevoItem] = useState<PCItem>({ nombre: '', precio: 0 });
  const [mensaje, setMensaje] = useState('');

  const cargarPcs = async () => {
    try {
      const res = await axios.get<PCBuild[]>('http://localhost:3001/pcpredeterminadas');
      setPcs(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    cargarPcs();
  }, []);

  const agregarComponente = () => {
    if (!nuevoItem.nombre || nuevoItem.precio <= 0) return;
    setComponentes([...componentes, nuevoItem]);
    setNuevoItem({ nombre: '', precio: 0 });
  };

  const crearPC = async () => {
    try {
      await axios.post('http://localhost:3001/pcpredeterminadas', {
        nombre,
        etiquetas: etiquetas.split(',').map((t) => t.trim()).filter((t) => t),
        programas: programas.split(',').map((p) => p.trim()).filter((p) => p),
        componentes,
      });
      setMensaje('PC creada');
      // Reset campos
      setNombre('');
      setEtiquetas('');
      setProgramas('');
      setComponentes([]);
      cargarPcs();
    } catch (err) {
      console.error(err);
      setMensaje('Error al crear PC');
    }
  };

  const precioTotal = componentes.reduce((acc, c) => acc + c.precio, 0);

  return (
    <div className="p-4 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">PCs Predeterminadas</h1>
      {mensaje && <p className="mb-4 text-green-700">{mensaje}</p>}
      <div className="mb-8">
        <h2 className="font-semibold mb-2">Crear nueva PC</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <input
            type="text"
            placeholder="Nombre de la PC"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="border p-2 rounded w-full"
          />
          <input
            type="text"
            placeholder="Etiquetas (separadas por comas)"
            value={etiquetas}
            onChange={(e) => setEtiquetas(e.target.value)}
            className="border p-2 rounded w-full"
          />
          <input
            type="text"
            placeholder="Programas/Juegos (separados por comas)"
            value={programas}
            onChange={(e) => setProgramas(e.target.value)}
            className="border p-2 rounded w-full"
          />
        </div>
        <div className="mb-4">
          <h3 className="font-semibold mb-2">Componentes</h3>
          <table className="w-full text-sm border mb-2">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 border">Nombre</th>
                <th className="p-2 border">Precio</th>
              </tr>
            </thead>
            <tbody>
              {componentes.map((c, idx) => (
                <tr key={idx}>
                  <td className="p-2 border">{c.nombre}</td>
                  <td className="p-2 border">${c.precio.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              placeholder="Nombre del componente"
              value={nuevoItem.nombre}
              onChange={(e) => setNuevoItem({ ...nuevoItem, nombre: e.target.value })}
              className="border p-1 rounded w-full"
            />
            <input
              type="number"
              placeholder="Precio"
              value={nuevoItem.precio}
              onChange={(e) =>
                setNuevoItem({ ...nuevoItem, precio: parseFloat(e.target.value) || 0 })
              }
              className="border p-1 rounded w-32"
            />
            <button onClick={agregarComponente} className="bg-gray-200 px-3 py-1 rounded">
              Añadir
            </button>
          </div>
          <div className="mb-4 text-right">Precio total: ${precioTotal.toFixed(2)}</div>
          <button onClick={crearPC} className="bg-blue-600 text-white px-4 py-2 rounded">
            Crear PC
          </button>
        </div>
      </div>
      <h2 className="font-semibold mb-2">Listado de PCs</h2>
      <ul className="space-y-4">
        {pcs.map((pc) => (
          <li key={pc.id} className="border p-3 rounded">
            <div className="font-medium">{pc.nombre}</div>
            <div className="text-sm text-gray-500">
              Etiquetas: {pc.etiquetas.join(', ')} | Programas: {pc.programas.join(', ')}
            </div>
            <div className="mt-2">
              <strong>Componentes:</strong>
              <ul className="list-disc ml-5">
                {pc.componentes.map((c, idx) => (
                  <li key={idx}>
                    {c.nombre} — ${c.precio.toFixed(2)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-2 font-bold">Precio Total: ${pc.precioTotal.toFixed(2)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}