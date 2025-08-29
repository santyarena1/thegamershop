import { useState } from 'react';
import axios from 'axios';

interface Plan {
  nombre: string;
  cuotas: number;
  porcentajeRecargo: number;
  total: number;
  cuota: number;
}

export default function Simulador() {
  const [precio, setPrecio] = useState(0);
  const [planes, setPlanes] = useState<Plan[]>([]);
  const [mensaje, setMensaje] = useState('');

  const calcular = async () => {
    try {
      const res = await axios.get<Plan[]>('http://localhost:3001/simulador/planes', {
        params: { precio },
      });
      setPlanes(res.data);
    } catch (err) {
      console.error(err);
      setMensaje('Error al calcular planes');
    }
  };

  return (
    <div className="p-4 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Simulador de Cuotas</h1>
      {mensaje && <p className="mb-4 text-red-700">{mensaje}</p>}
      <div className="mb-4">
        <input
          type="number"
          value={precio}
          onChange={(e) => setPrecio(parseFloat(e.target.value) || 0)}
          placeholder="Precio base"
          className="border p-2 rounded w-full"
        />
      </div>
      <button onClick={calcular} className="bg-blue-600 text-white px-4 py-2 rounded mb-4">
        Calcular
      </button>
      {planes.length > 0 && (
        <table className="w-full text-sm border">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-2 border">Plan</th>
              <th className="p-2 border">Cuotas</th>
              <th className="p-2 border">Recargo</th>
              <th className="p-2 border">Total</th>
              <th className="p-2 border">Valor de Cuota</th>
            </tr>
          </thead>
          <tbody>
            {planes.map((p, idx) => (
              <tr key={idx}>
                <td className="border p-2">{p.nombre}</td>
                <td className="border p-2 text-center">{p.cuotas}</td>
                <td className="border p-2 text-center">{(p.porcentajeRecargo * 100).toFixed(0)}%</td>
                <td className="border p-2 text-right">${p.total.toFixed(2)}</td>
                <td className="border p-2 text-right">${p.cuota.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}