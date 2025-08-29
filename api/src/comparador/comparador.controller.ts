import { Controller, Get, Query } from '@nestjs/common';
import { ComparadorService } from './comparador.service';

@Controller('comparador')
export class ComparadorController {
  constructor(private readonly comparadorService: ComparadorService) {}

  /**
   * Endpoint principal para buscar productos.
   * Admite parámetros de consulta:
   *  - q: término de búsqueda
   *  - tipo: minorista | mayorista | masiva
   */
  @Get()
  async buscar(
    @Query('q') query = '',
    @Query('tipo') tipo: 'minorista' | 'mayorista' | 'masiva' = 'masiva',
  ) {
    return this.comparadorService.buscar(query, tipo);
  }

  /**
   * Devuelve la lista de categorías y sus márgenes configurados.
   */
  @Get('categorias')
  obtenerCategorias() {
    return this.comparadorService.obtenerCategorias();
  }
}