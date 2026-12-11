import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Brackets } from 'typeorm';
import { Task, TaskStatus, TaskPriority } from '../entities/task.entity';
import { UserRole } from '../entities/user.entity';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,
  ) {}

  async findAll(
    user: { userId: number; role: string },
    query: { status?: string; priority?: string; assigneeId?: string; search?: string; sort?: string },
  ) {
    const qb = this.taskRepo
      .createQueryBuilder('task')
      .leftJoin('task.assignedTo', 'assignedTo')
      .leftJoin('task.createdBy', 'createdBy')
      .addSelect([
        'assignedTo.id',
        'assignedTo.name',
        'assignedTo.email',
        'createdBy.id',
        'createdBy.name',
        'createdBy.email',
      ]);

    // Хүснэгт 4: USER зөвхөн өөрийн үүсгэсэн ЭСВЭЛ өөрт хуваарилагдсаныг харна
    if (user.role !== UserRole.ADMIN) {
      qb.andWhere(
        new Brackets((b) => {
          b.where('task.createdById = :uid', { uid: user.userId }).orWhere(
            'task.assignedToId = :uid',
            { uid: user.userId },
          );
        }),
      );
    }

    if (query.status && query.status !== 'ALL') {
      qb.andWhere('task.status = :status', { status: query.status });
    }
    if (query.priority && query.priority !== 'ALL') {
      qb.andWhere('task.priority = :priority', { priority: query.priority });
    }
    if (query.assigneeId && query.assigneeId !== 'ALL') {
      qb.andWhere('task.assignedToId = :aid', { aid: Number(query.assigneeId) });
    }
    if (query.search) {
      qb.andWhere('(task.title LIKE :s OR task.description LIKE :s)', { s: `%${query.search}%` });
    }

    if (query.sort === 'DUE_DATE') {
      qb.orderBy('task.dueDate', 'ASC');
    } else {
      qb.orderBy('task.createdAt', 'DESC');
    }

    return qb.getMany();
  }

  async getStats(user: { userId: number; role: string }) {
    const tasks = await this.findAll(user, {});
    const now = new Date();

    return {
      total: tasks.length,
      todo: tasks.filter((t) => t.status === TaskStatus.TODO).length,
      inProgress: tasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length,
      done: tasks.filter((t) => t.status === TaskStatus.DONE).length,
      overdue: tasks.filter(
        (t) => t.status !== TaskStatus.DONE && t.dueDate && new Date(t.dueDate) < now,
      ).length,
    };
  }

  async create(body: any, currentUser: { userId: number; role: string }) {
    return this.taskRepo.save({
      title: body.title,
      description: body.description || '',
      status: TaskStatus.TODO,
      priority: body.priority || TaskPriority.MEDIUM,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      assignedToId: body.assignedToId ? Number(body.assignedToId) : currentUser.userId,
      createdById: currentUser.userId,
    });
  }

  // FR-06: Үүсгэгч болон ADMIN бүгдийг засна. Хариуцагч зөвхөн төлөв өөрчилнө.
  async update(id: number, body: any, currentUser: { userId: number; role: string }) {
    const task = await this.taskRepo.findOne({ where: { id } });
    if (!task) throw new NotFoundException('Даалгавар олдсонгүй');

    const isAdmin = currentUser.role === UserRole.ADMIN;
    const isCreator = task.createdById === currentUser.userId;
    const isAssignee = task.assignedToId === currentUser.userId;

    if (!isAdmin && !isCreator && !isAssignee) {
      throw new ForbiddenException('Танд энэ даалгаварт хандах эрх байхгүй');
    }

    // Зөвхөн хариуцагч бол (үүсгэгч биш, админ биш) зөвхөн status өөрчилнө
    if (!isAdmin && !isCreator && isAssignee) {
      if (body.status) {
        task.status = body.status;
        return this.taskRepo.save(task);
      }
      throw new ForbiddenException('Хариуцагч зөвхөн даалгаврын төлөвийг өөрчлөх эрхтэй');
    }

    Object.assign(task, {
      title: body.title ?? task.title,
      description: body.description ?? task.description,
      status: body.status ?? task.status,
      priority: body.priority ?? task.priority,
      dueDate: body.dueDate !== undefined ? (body.dueDate ? new Date(body.dueDate) : null) : task.dueDate,
      assignedToId: body.assignedToId !== undefined ? Number(body.assignedToId) : task.assignedToId,
    });

    return this.taskRepo.save(task);
  }

  // FR-07: Зөвхөн үүсгэгч эсвэл ADMIN устгана
  async remove(id: number, currentUser: { userId: number; role: string }) {
    const task = await this.taskRepo.findOne({ where: { id } });
    if (!task) throw new NotFoundException('Даалгавар олдсонгүй');

    if (currentUser.role !== UserRole.ADMIN && task.createdById !== currentUser.userId) {
      throw new ForbiddenException('Зөвхөн үүсгэгч эсвэл Админ устгах эрхтэй');
    }

    await this.taskRepo.remove(task);
    return { deleted: true, id };
  }
}