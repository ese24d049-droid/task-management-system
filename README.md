# TaskFlow — Task Management System

NestJS, React (Vite) болон MySQL ашиглан хөгжүүлсэн багийн даалгавар удирдах веб систем.

## Технологийн бүтэц
- **Backend:** NestJS, TypeORM, JWT Authentication, Bcrypt, Swagger (`/api`)
- **Frontend:** React, Vite, Axios, Lucide Icons
- **Database:** MySQL 8.0 (`users`, `tasks` 1:N холбоос)

---

## Суулгах ба Ажиллуулах заавар

### 1. Өгөгдлийн сан (MySQL) бэлдэх
MySQL дээр `task_db` нэртэй хоосон өгөгдлийн сан үүсгэнэ:
```sql
CREATE DATABASE task_db;
```

### 2. Backend ажиллуулах
```bash
cd backend
npm install
cp .env.example .env
# .env файл дотор өөрийн MySQL gggggggggggggggggggggg
npm run start:dev
```
*Систем анх асах үед `seed.service.ts` автоматаар ажиллаж 1 Admin, 2 User, 8 жишиг даалгавар үүсгэнэ.*
- **Backend API:** `http://localhost:3001`
- **Swagger Documentation:** `http://localhost:3001/api`

### 3. Frontend ажиллуулах
Шинэ terminal нээж доорх командыг ажиллуулна:
```bash
cd frontend
npm install
npm run dev
```
- **Веб аппликейшн:** `http://localhost:5173`

---

## Туршилтын хэрэглэгчийн эрхүүд энд байнааu (Seed Data)

| Эрх (Role) | Имэйл хаяг | Нууц үг | Боломжууд |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@task.mn` | `admin123` | Бүх даалгаврыг харах, засах, устгах, хэрэглэгчийн эрх солих |
| **USER** | `user1@task.mn` | `user1234` | Өөрийн үүсгэсэн болон өөрт оноогдсон даалгаврыг удирдах |
| **USER** | `user2@task.mn` | `user1234` | Өөрийн үүсгэсэн болон өөрт оноогдсон даалгаврыг удирдах |