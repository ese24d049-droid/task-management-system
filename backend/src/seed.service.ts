import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole } from './entities/user.entity';
import { Task, TaskPriority, TaskStatus } from './entities/task.entity';

@Injectable()
export class SeedService implements OnModuleInit {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Task) private readonly taskRepo: Repository<Task>,
  ) {}

  async onModuleInit() {
    const taskCount = await this.taskRepo.count();
    if (taskCount >= 8) return;

    

    const adminPass = await bcrypt.hash('admin123', 10);
    const userPass = await bcrypt.hash('user1234', 10);

    const admin = await this.userRepo.save({
      name: 'Системийн Админ',
      email: 'admin@task.mn',
      password: adminPass,
      role: UserRole.ADMIN,
    });

    const user1 = await this.userRepo.save({
      name: 'Бат-Эрдэнэ',
      email: 'user1@task.mn',
      password: userPass,
      role: UserRole.USER,
    });

    const user2 = await this.userRepo.save({
      name: 'Сарантуяа',
      email: 'user2@task.mn',
      password: userPass,
      role: UserRole.USER,
    });

    const day = 86400000;
    await this.taskRepo.save([
      {
        title: 'Database schema ба ER диаграмм',
        description: 'MySQL 8.0 дээр users болон tasks хүснэгтийн холбоос үүсгэх',
        status: TaskStatus.DONE,
        priority: TaskPriority.LOW,
        dueDate: new Date(Date.now() - 2 * day),
        createdById: admin.id,
        assignedToId: user1.id,
      },
      {
        title: 'Login page хөгжүүлэх',
        description: 'JWT нэвтрэх болон бүртгүүлэх форм, validation хийх',
        status: TaskStatus.TODO,
        priority: TaskPriority.HIGH,
        dueDate: new Date(Date.now() + 2 * day),
        createdById: admin.id,
        assignedToId: user1.id,
      },
      {
        title: 'REST API холбох',
        description: 'Axios interceptor ашиглан Bearer token дамжуулах',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.MEDIUM,
        dueDate: new Date(Date.now() + 3 * day),
        createdById: admin.id,
        assignedToId: user2.id,
      },
      {
        title: 'Swagger API баримтжуулалт',
        description: 'Бүх endpoint-уудыг Swagger дээр тайлбарлаж оруулах',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        dueDate: new Date(Date.now() - 1 * day), // Хугацаа хэтэрсэн жишээ
        createdById: admin.id,
        assignedToId: user2.id,
      },
      {
        title: 'Хайлт ба шүүлтүүрийн хэсэг',
        description: 'Нэр, төлөв, чухал зэргээр шүүх функц',
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        dueDate: new Date(Date.now() + 4 * day),
        createdById: user1.id,
        assignedToId: user1.id,
      },
      {
        title: 'Хэрэглэгчийн эрх шалгах Guard',
        description: 'ADMIN болон USER эрхийн ялгааг Backend дээр шалгах',
        status: TaskStatus.DONE,
        priority: TaskPriority.HIGH,
        dueDate: new Date(Date.now() - 3 * day),
        createdById: admin.id,
        assignedToId: admin.id,
      },
      {
        title: 'Dashboard статистик карт',
        description: 'Нийт, хийх, хийгдэж буй, дууссан, хугацаа хэтэрсэн тооцоолол',
        status: TaskStatus.TODO,
        priority: TaskPriority.LOW,
        dueDate: new Date(Date.now() + 5 * day),
        createdById: user2.id,
        assignedToId: user1.id,
      },
      {
        title: 'Бие даалтын тайлан ба README',
        description: 'Суулгах заавар болон системийн танилцуулга бэлтгэх',
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        dueDate: new Date(Date.now() + 6 * day),
        createdById: user1.id,
        assignedToId: user2.id,
      },
    ]);

    console.log('✅ Seed амжилттай: 1 Admin, 2 User, 8 Tasks үүслээ!');
  }
}