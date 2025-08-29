import { Injectable } from '@nestjs/common';

/**
 * Servicio que encapsula la lógica de búsqueda de productos y cálculo de precios.
 * Para esta versión simplificada se trabaja con datos en memoria. En una versión
 * completa se consultarían bases de datos y servicios externos (scraping minoristas).
 */
@Injectable()
export class ComparadorService {
  // Categorías con márgenes preconfigurados (ejemplo)
  private readonly categorias = [
    { id: 1, nombre: 'Componentes', margen: 0.25 },
    { id: 2, nombre: 'Periféricos', margen: 0.2 },
    { id: 3, nombre: 'Accesorios', margen: 0.15 },
  ];

  // Catálogo de productos ficticios para búsquedas de ejemplo
  private readonly catalogo = [
    { sku: 'CPU123', nombre: 'Procesador Ryzen 5 5600X', costo: 200, tienda: 'GamerShop' },
    { sku: 'CPU124', nombre: 'Procesador Intel i5 12400', costo: 180, tienda: 'PreciosGamer' },
    { sku: 'GPU123', nombre: 'Tarjeta RTX 4060', costo: 300, tienda: 'ProveedorMayorista' },
    { sku: 'MB123', nombre: 'Motherboard B550', costo: 120, tienda: 'ProveedorMayorista' },
  ];

  buscar(query: string, tipo: 'minorista' | 'mayorista' | 'masiva') {
    const termino = query.toLowerCase();
    let resultados = this.catalogo.filter((p) =>
      p.nombre.toLowerCase().includes(termino),
    );
    // Filtrado según tipo de búsqueda
    if (tipo === 'minorista') {
      resultados = resultados.filter((p) => p.tienda === 'GamerShop' || p.tienda === 'PreciosGamer');
    } else if (tipo === 'mayorista') {
      resultados = resultados.filter((p) => p.tienda === 'ProveedorMayorista');
    }
    // En una implementación completa, aquí se dispararía scraping asíncrono y sondeo.
    // Para esta versión simplificada retornamos el listado filtrado.
    return {
      estado: 'completo',
      resultados,
    };
  }

  obtenerCategorias() {
    return this.categorias;
  }
}