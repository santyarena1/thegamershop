import { useState } from 'react';
import axios from 'axios';

interface PedidoItem {
  sku: string;
  nombre: string;
  cantidad: number;
  precio: number;
}

interface Pago {
  metodo: string;
  monto: number;
  moneda: string;
  tipoCambio?: number;
}

export default function Pedidos() {
  const [cliente, setCliente] = useState({
    nombre: '',
    telefono: '',
    email: '',
    direccion: '',
  });
  const [items, setItems] = useState<PedidoItem[]>([
    { sku: '', nombre: '', cantidad: 1, precio: 0 },
  ]);
  const [pagos, setPagos] = useState<Pago[]>([
    { metodo: 'Efectivo', monto: 0, moneda: 'ARS', tipoCambio: undefined },
  ]);
  const [mensaje, setMensaje] = useState('');

  const agregarItem = () => {
    setItems([...items, { sku: '', nombre: '', cantidad: 1, precio: 0 }]);
  };

  const actualizarItem = (idx: number, campo: keyof PedidoItem, valor: any) => {
    const nuevos = [...items];
    if (campo === 'cantidad' || campo === 'precio') {
      nuevos[idx][campo] = parseFloat(valor) || 0;
    } else {
      nuevos[idx][campo] = valor;
    }
    setItems(nuevos);
  };

  const agregarPago = () => {
    setPagos([
      ...pagos,
      { metodo: 'Efectivo', monto: 0, moneda: 'ARS', tipoCambio: undefined },
    ]);
  };

  const actualizarPago = (idx: number, campo: keyof Pago, valor: any) => {
    const nuevos = [...pagos];
    if (campo === 'monto' || campo === 'tipoCambio') {
      nuevos[idx][campo] = parseFloat(valor) || undefined;
    } else {
      nuevos[idx][campo] = valor;
      if (campo === 'moneda' && valor === 'ARS') {
        nuevos[idx].tipoCambio = undefined;
      }
    }
    setPagos(nuevos);
  };

  const calcularTotales = () => {
    let total = 0;
    items.forEach((i) => {
      total += i.precio * i.cantidad;
    });
    let pagado = 0;
    pagos.forEach((p) => {
      if (p.moneda !== 'ARS' && p.tipoCambio) {
        pagado += p.monto * p.tipoCambio;
      } else {
        pagado += p.monto;
      }
    });
    const saldo = total - pagado;
    return { total, pagado, saldo };
  };

  const { total, pagado, saldo } = calcularTotales();

  const guardarPedido = async () => {
    try {
      await axios.post('http://localhost:3001/pedidos', {
        cliente,
        items,
        pagos,
      });
      setMensaje('Pedido guardado correctamente');
      // Resetear valores
      setCliente({ nombre: '', telefono: '', email: '', direccion: '' });
      setItems([{ sku: '', nombre: '', cantidad: 1, precio: 0 }]);
      setPagos([
        { metodo: 'Efectivo', monto: 0, moneda: 'ARS', tipoCambio: undefined },
      ]);
    } catch (err) {
      console.error(err);
      setMensaje('Error al guardar el pedido');
    }
  };

  return (
    <div className="p-4 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Módulo Pedidos</h1>
      {mensaje && <p className="mb-4 text-green-700">{mensaje}</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <input
          type="text"
          placeholder="Nombre del cliente"
          value={cliente.nombre}
          onChange={(e) => setCliente({ ...cliente, nombre: e.target.value })}
          className="border p-2 rounded w-full"
        />
        <input
          type="text"
          placeholder="Teléfono"
          value={cliente.telefono}
          onChange={(e) => setCliente({ ...cliente, telefono: e.target.value })}
          className="border p-2 rounded w-full"
        />
        <input
          type="email"
          placeholder="Email"
          value={cliente.email}
          onChange={(e) => setCliente({ ...cliente, email: e.target.value })}
          className="border p-2 rounded w-full"
        />
        <input
          type="text"
          placeholder="Dirección"
          value={cliente.direccion}
          onChange={(e) => setCliente({ ...cliente, direccion: e.target.value })}
          className="border p-2 rounded w-full"
        />
      </div>
      <h2 className="font-semibold mb-2">Productos</h2>
      <table className="w-full text-sm border mb-2">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-2 border">SKU</th>
            <th className="p-2 border">Nombre</th>
            <th className="p-2 border">Cantidad</th>
            <th className="p-2 border">Precio</th>
            <th className="p-2 border">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => {
            const subtotalItem = item.precio * item.cantidad;
            return (
              <tr key={idx}>
                <td className="border p-2">
                  <input
                    type="text"
                    value={item.sku}
                    onChange={(e) => actualizarItem(idx, 'sku', e.target.value)}
                    className="border p-1 rounded w-full"
                  />
                </td>
                <td className="border p-2">
                  <input
                    type="text"
                    value={item.nombre}
                    onChange={(e) => actualizarItem(idx, 'nombre', e.target.value)}
                    className="border p-1 rounded w-full"
                  />
                </td>
                <td className="border p-2">
                  <input
                    type="number"
                    min={1}
                    value={item.cantidad}
                    onChange={(e) => actualizarItem(idx, 'cantidad', e.target.value)}
                    className="border p-1 rounded w-full"
                  />
                </td>
                <td className="border p-2">
                  <input
                    type="number"
                    value={item.precio}
                    onChange={(e) => actualizarItem(idx, 'precio', e.target.value)}
                    className="border p-1 rounded w-full"
                  />
                </td>
                <td className="border p-2 text-right">${subtotalItem.toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button onClick={agregarItem} className="mb-4 bg-gray-200 px-3 py-1 rounded">
        Añadir Producto
      </button>
      <h2 className="font-semibold mb-2">Pagos</h2>
      <table className="w-full text-sm border mb-2">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-2 border">Método</th>
            <th className="p-2 border">Monto</th>
            <th className="p-2 border">Moneda</th>
            <th className="p-2 border">Tipo de Cambio</th>
          </tr>
        </thead>
        <tbody>
          {pagos.map((pago, idx) => (
            <tr key={idx}>
              <td className="border p-2">
                <select
                  value={pago.metodo}
                  onChange={(e) => actualizarPago(idx, 'metodo', e.target.value)}
                  className="border p-1 rounded w-full"
                >
                  <option value="Efectivo">Efectivo</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Tarjeta">Tarjeta</option>
                  <option value="USD">USD</option>
                  <option value="USDT">USDT</option>
                </select>
              </td>
              <td className="border p-2">
                <input
                  type="number"
                  value={pago.monto}
                  onChange={(e) => actualizarPago(idx, 'monto', e.target.value)}
                  className="border p-1 rounded w-full"
                />
              </td>
              <td className="border p-2">
                <select
                  value={pago.moneda}
                  onChange={(e) => actualizarPago(idx, 'moneda', e.target.value)}
                  className="border p-1 rounded w-full"
                >
                  <option value="ARS">ARS</option>
                  <option value="USD">USD</option>
                  <option value="USDT">USDT</option>
                </select>
              </td>
              <td className="border p-2">
                {pago.moneda !== 'ARS' && (
                  <input
                    type="number"
                    value={pago.tipoCambio || ''}
                    placeholder="Tipo de cambio"
                    onChange={(e) => actualizarPago(idx, 'tipoCambio', e.target.value)}
                    className="border p-1 rounded w-full"
                  />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button onClick={agregarPago} className="mb-4 bg-gray-200 px-3 py-1 rounded">
        Añadir Pago
      </button>
      <div className="mb-4 flex flex-col items-end text-sm">
        <div>Total Venta: ${total.toFixed(2)}</div>
        <div>Total Abonado: ${pagado.toFixed(2)}</div>
        <div className="font-bold">Saldo Restante: ${saldo.toFixed(2)}</div>
      </div>
      <button onClick={guardarPedido} className="bg-blue-600 text-white px-4 py-2 rounded">
        Guardar Pedido
      </button>
    </div>
  );
}