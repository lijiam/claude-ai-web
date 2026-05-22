import { Module } from '@nestjs/common'
import { CardKeyService } from './cardkey.service'
@Module({ providers: [CardKeyService], exports: [CardKeyService] })
export class CardKeyModule {}
