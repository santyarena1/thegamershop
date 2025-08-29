import { useEffect, useState } from 'react';
import axios from 'axios';

interface Producto {
  sku: string;
  nombre: string;
  costo: number;
  tienda: string;
}

interface Categoria {
  id: number;
  nombre: string;
  margen: number;
}

export default function Comparador() {
  const [query, setQuery] = useState('');
  const [tipo, setTipo] = useState<'minorista' | 'mayorista' | 'masiva'>('masiva');
  const [resultados, setResultados] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [fijados, setFijados] = useState<Producto[]>([]);

  useEffect(() => {
    // Cargar categorías al inicio
    axios
      .get<Categoria[]>('http://localhost:3001/comparador/categorias')
      .then((res) => setCategorias(res.data))
      .catch(() => setCategorias([]));
  }, []);

  const buscar = async () => {
    if (!query) return;
    try {
      const res = await axios.get('http://localhost:3001/comparador', {
        params: { q: query, tipo },
      });
      setResultados(res.data.resultados || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fijarProducto = (producto: Producto) => {
    setFijados((prev) => {
      if (prev.find((p) => p.sku === producto.sku)) return prev;
      return [...prev, producto];
    });
  };

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Comparador de Precios</h1>
      <div className="mb-4 flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar producto..."
          className="flex-1 border p-2 rounded"
        />
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value as any)}
          className="border p-2 rounded"
        >
          <option value="masiva">Masiva</option>
          <option value="minorista">Minorista</option>
          <option value="mayorista">Mayorista</option>
        </select>
        <button onClick={buscar} className="bg-blue-600 text-white px-4 py-2 rounded">
          Buscar
        </button>
      </div>
      {fijados.length > 0 && (
        <div className="mb-4">
          <h2 className="font-semibold mb-2">Productos fijados</h2>
          <ul className="space-y-1">
            {fijados.map((p) => (
              <li key={p.sku} className="flex justify-between bg-gray-100 p-2 rounded">
                <span>{p.nombre} ({p.sku})</span>
                <span className="font-mono">${p.costo.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <h2 className="font-semibold mb-2">Resultados</h2>
      <ul className="space-y-2">
        {resultados.map((p) => (
          <li key={p.sku} className="border p-3 rounded flex justify-between items-center">
            <div>
              <div className="font-medium">{p.nombre}</div>
              <div className="text-sm text-gray-500">SKU: {p.sku} — Tienda: {p.tienda}</div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono mr-2">${p.costo.toFixed(2)}</span>
              <button
                onClick={() => fijarProducto(p)}
                className="text-sm bg-green-600 text-white px-2 py-1 rounded"
              >
                Fijar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}