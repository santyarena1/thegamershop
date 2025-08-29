import { useState } from 'react';
import axios from 'axios';

interface Item {
  componente: string;
  cantidad: number;
  costo: number;
  markup: number;
  iva: number;
}

export default function Presupuestos() {
  const [cliente, setCliente] = useState('');
  const [descuento, setDescuento] = useState(0);
  const [items, setItems] = useState<Item[]>([
    { componente: '', cantidad: 1, costo: 0, markup: 1.3, iva: 0.21 },
  ]);
  const [mensaje, setMensaje] = useState('');

  const agregarFila = () => {
    setItems([...items, { componente: '', cantidad: 1, costo: 0, markup: 1.3, iva: 0.21 }]);
  };

  const actualizarItem = (index: number, campo: keyof Item, valor: any) => {
    const nuevos = [...items];
    // Convertir numéricos
    if (campo === 'cantidad' || campo === 'costo' || campo === 'markup' || campo === 'iva') {
      nuevos[index][campo] = parseFloat(valor) || 0;
    } else {
      nuevos[index][campo] = valor;
    }
    setItems(nuevos);
  };

  const calcularTotales = () => {
    let subtotal = 0;
    let ivaTotal = 0;
    items.forEach((item) => {
      const precioVenta = item.costo * item.markup;
      const subtotalItem = precioVenta * item.cantidad;
      const ivaItem = subtotalItem * item.iva;
      subtotal += subtotalItem;
      ivaTotal += ivaItem;
    });
    const total = subtotal + ivaTotal - descuento;
    return { subtotal, ivaTotal, total };
  };

  const guardarPresupuesto = async () => {
    try {
      await axios.post('http://localhost:3001/presupuestos', {
        cliente,
        descuento,
        items,
      });
      setMensaje('Presupuesto guardado correctamente');
      // Resetear
      setCliente('');
      setDescuento(0);
      setItems([{ componente: '', cantidad: 1, costo: 0, markup: 1.3, iva: 0.21 }]);
    } catch (err) {
      console.error(err);
      setMensaje('Error al guardar');
    }
  };

  const { subtotal, ivaTotal, total } = calcularTotales();

  return (
    <div className="p-4 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Crear Presupuesto</h1>
      {mensaje && <p className="mb-4 text-green-700">{mensaje}</p>}
      <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <input
          type="text"
          value={cliente}
          onChange={(e) => setCliente(e.target.value)}
          placeholder="Cliente"
          className="border p-2 rounded w-full"
        />
        <input
          type="number"
          value={descuento}
          onChange={(e) => setDescuento(parseFloat(e.target.value) || 0)}
          placeholder="Descuento"
          className="border p-2 rounded w-full"
        />
      </div>
      <table className="w-full text-sm border mb-4">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-2 border">Componente</th>
            <th className="p-2 border">Cant.</th>
            <th className="p-2 border">Costo</th>
            <th className="p-2 border">Mark-Up</th>
            <th className="p-2 border">IVA</th>
            <th className="p-2 border">Precio Venta</th>
            <th className="p-2 border">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => {
            const precioVenta = item.costo * item.markup;
            const subtotalItem = precioVenta * item.cantidad;
            return (
              <tr key={idx}>
                <td className="p-2 border">
                  <input
                    type="text"
                    value={item.componente}
                    onChange={(e) => actualizarItem(idx, 'componente', e.target.value)}
                    className="border p-1 rounded w-full"
                  />
                </td>
                <td className="p-2 border">
                  <input
                    type="number"
                    value={item.cantidad}
                    min={1}
                    onChange={(e) => actualizarItem(idx, 'cantidad', e.target.value)}
                    className="border p-1 rounded w-full"
                  />
                </td>
                <td className="p-2 border">
                  <input
                    type="number"
                    value={item.costo}
                    onChange={(e) => actualizarItem(idx, 'costo', e.target.value)}
                    className="border p-1 rounded w-full"
                  />
                </td>
                <td className="p-2 border">
                  <input
                    type="number"
                    step="0.01"
                    value={item.markup}
                    onChange={(e) => actualizarItem(idx, 'markup', e.target.value)}
                    className="border p-1 rounded w-full"
                  />
                </td>
                <td className="p-2 border">
                  <select
                    value={item.iva}
                    onChange={(e) => actualizarItem(idx, 'iva', e.target.value)}
                    className="border p-1 rounded w-full"
                  >
                    <option value={0.105}>10.5%</option>
                    <option value={0.21}>21%</option>
                  </select>
                </td>
                <td className="p-2 border text-right">${precioVenta.toFixed(2)}</td>
                <td className="p-2 border text-right">${subtotalItem.toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button onClick={agregarFila} className="mb-4 bg-gray-200 px-3 py-1 rounded">
        Añadir Ítem
      </button>
      <div className="mb-4 flex flex-col items-end text-sm">
        <div>Subtotal: ${subtotal.toFixed(2)}</div>
        <div>IVA Total: ${ivaTotal.toFixed(2)}</div>
        <div>Descuento: ${descuento.toFixed(2)}</div>
        <div className="font-bold">Total Final: ${total.toFixed(2)}</div>
      </div>
      <button
        onClick={guardarPresupuesto}
        className="bg-blue-600 text-white px-4 py-2 rounded"
      >
        Guardar Presupuesto
      </button>
    </div>
  );
}