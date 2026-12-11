import { Injectable, UnauthorizedException, ConflictException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { User, UserRole } from '../entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  async register(name: string, email: string, password: string) {
    if (!password || password.length < 8) {
      throw new BadRequestException('Нууц үг 8-аас доошгүй тэмдэгттэй байх ёстой');
    }
    const exists = await this.userRepo.findOne({ where: { email } });
    if (exists) throw new ConflictException('Энэ имэйл хаяг бүртгэлтэй байна');

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await this.userRepo.save({
      name,
      email,
      password: hashedPassword,
      role: UserRole.USER,
    });
    return this.buildAuthResponse(user);
  }

  async login(email: string, password: string) {
    const user = await this.userRepo.findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Имэйл эсвэл нууц үг буруу байна');
    }
    return this.buildAuthResponse(user);
  }

  async getAllUsers() {
    return this.userRepo.find({
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
  }

  async updateUserRole(id: number, role: UserRole, currentUser: { role: string }) {
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Зөвхөн Админ эрх өөрчилнө');
    }
    await this.userRepo.update(id, { role });
    return { id, role };
  }

  private buildAuthResponse(user: User) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }
}