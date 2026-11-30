import {
    Body,
    Controller,
    Delete,
    Get,
    Headers,
    UnauthorizedException,
    HttpCode,
    HttpStatus,
    Param,
    Patch,
    Post,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';
import { requireSessionUser } from '../common/session';

@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    @Post()
    create(@Body() createUserDto: CreateUserDto, @Headers('cookie') cookie?: string) {
        requireSessionUser(cookie);
        return this.usersService.create(createUserDto);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @Headers('cookie') cookie?: string) {
        this.assertOwner(id, cookie);
        return this.usersService.findOne(id);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto, @Headers('cookie') cookie?: string) {
        this.assertOwner(id, cookie);
        return this.usersService.update(id, updateUserDto);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    remove(@Param('id') id: string, @Headers('cookie') cookie?: string) {
        this.assertOwner(id, cookie);
        return this.usersService.remove(id);
    }

    private assertOwner(id: string, cookie?: string): void {
        if (requireSessionUser(cookie) !== id) throw new UnauthorizedException('La cuenta no pertenece a la sesión actual');
    }
}
