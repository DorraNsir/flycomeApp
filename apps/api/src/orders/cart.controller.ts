import { Body, Controller, Get, HttpCode, Param, Post, Put, UseGuards } from '@nestjs/common';
import {
  type AddToCartRequest,
  addToCartSchema,
  type Cart,
  type CartOptions,
  type RepairerAccount,
  type UpdateCartItemRequest,
  updateCartItemSchema,
} from '@flycome/shared';

import { CurrentAccount, RepairerGuard } from '../auth/auth.guard.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { CartService } from './cart.service.js';

/** Every change answers with the whole cart. */
@Controller('cart')
@UseGuards(RepairerGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  get(@CurrentAccount() account: RepairerAccount): Promise<Cart> {
    return this.cart.get(account.id);
  }

  @Get('options/:productId')
  options(
    @CurrentAccount() account: RepairerAccount,
    @Param('productId') productId: string,
  ): Promise<CartOptions> {
    return this.cart.options(account.id, productId);
  }

  @Post('items')
  add(
    @CurrentAccount() account: RepairerAccount,
    @Body(new ZodPipe(addToCartSchema)) body: AddToCartRequest,
  ): Promise<Cart> {
    return this.cart.add(account.id, body);
  }

  @Put('items/:id')
  update(
    @CurrentAccount() account: RepairerAccount,
    @Param('id') id: string,
    @Body(new ZodPipe(updateCartItemSchema)) body: UpdateCartItemRequest,
  ): Promise<Cart> {
    return this.cart.update(account.id, id, body);
  }

  @Post('items/:id/remove')
  @HttpCode(200)
  remove(@CurrentAccount() account: RepairerAccount, @Param('id') id: string): Promise<Cart> {
    return this.cart.remove(account.id, id);
  }

  @Post('items/:id/check')
  @HttpCode(200)
  askAgain(@CurrentAccount() account: RepairerAccount, @Param('id') id: string): Promise<Cart> {
    return this.cart.askAgain(account.id, id);
  }
}
