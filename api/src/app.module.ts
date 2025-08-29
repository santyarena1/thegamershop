import { Module } from '@nestjs/common';
import { ComparadorController } from './comparador/comparador.controller';
import { ComparadorService } from './comparador/comparador.service';
import { PresupuestosController } from './presupuestos/presupuestos.controller';
import { PresupuestosService } from './presupuestos/presupuestos.service';
import { StockController } from './stock/stock.controller';
import { StockService } from './stock/stock.service';
import { PedidosController } from './pedidos/pedidos.controller';
import { PedidosService } from './pedidos/pedidos.service';
import { PcpredeterminadasController } from './pcpredeterminadas/pcpredeterminadas.controller';
import { PcpredeterminadasService } from './pcpredeterminadas/pcpredeterminadas.service';
import { SimuladorController } from './simulador/simulador.controller';
import { SimuladorService } from './simulador/simulador.service';

@Module({
  controllers: [
    ComparadorController,
    PresupuestosController,
    StockController,
    PedidosController,
    PcpredeterminadasController,
    SimuladorController,
  ],
  providers: [
    ComparadorService,
    PresupuestosService,
    StockService,
    PedidosService,
    PcpredeterminadasService,
    SimuladorService,
  ],
})
export class AppModule {}