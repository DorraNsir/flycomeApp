import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { CreditModule } from '../credit/credit.module.js';
import { CartController } from './cart.controller.js';
import { CartService } from './cart.service.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  imports: [AuthModule, CreditModule],
  controllers: [CartController, OrdersController],
  providers: [CartService, OrdersService],
})
export class OrdersModule {}
