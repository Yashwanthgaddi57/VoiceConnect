# Deployment Guide

## Quick Start (Development)

### Using Docker Compose (Recommended)

```bash
# 1. Clone repository
git clone <repository-url>
cd voice-room-app

# 2. Create environment file
cp .env.example .env

# 3. (Optional) Edit .env with your settings
nano .env

# 4. Start all services
docker-compose up --build

# 5. Access application
# Frontend: http://localhost:3000
# Backend: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

### Manual Setup

#### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Linux/Mac:
source venv/bin/activate
# On Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables
export DATABASE_URL="postgresql://user:pass@localhost:5432/voiceroom"
export SECRET_KEY="your-secret-key"

# Run migrations
alembic upgrade head

# Start server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Set environment variables
echo "VITE_API_URL=http://localhost:8000" > .env.local
echo "VITE_WS_URL=ws://localhost:8000" >> .env.local

# Start development server
npm run dev
```

#### Database Setup

```bash
# Start PostgreSQL (if not using Docker)
# On Mac with Homebrew:
brew services start postgresql

# On Ubuntu:
sudo systemctl start postgresql

# Create database
createdb voiceroom

# Or using psql:
psql -U postgres
CREATE DATABASE voiceroom;
\q
```

## Production Deployment

### Prerequisites

- Domain name with DNS configured
- SSL certificate (Let's Encrypt recommended)
- Server with Docker installed
- Firewall configured (ports 80, 443, 5432)

### Environment Configuration

Create production `.env`:

```bash
# Database
POSTGRES_USER=voiceroom_prod
POSTGRES_PASSWORD=<strong-random-password>
POSTGRES_DB=voiceroom_prod
DATABASE_URL=postgresql://voiceroom_prod:<password>@db:5432/voiceroom_prod

# Backend
SECRET_KEY=<generate-with-openssl-rand-hex-32>
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
BACKEND_CORS_ORIGINS=["https://yourdomain.com","https://www.yourdomain.com"]

# Frontend
VITE_API_URL=https://api.yourdomain.com
VITE_WS_URL=wss://api.yourdomain.com
```

### Generate Secure Secret Key

```bash
openssl rand -hex 32
```

### Docker Compose Production

Create `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    restart: always
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - voiceroom-network

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    restart: always
    environment:
      DATABASE_URL: ${DATABASE_URL}
      SECRET_KEY: ${SECRET_KEY}
      ALGORITHM: ${ALGORITHM}
      ACCESS_TOKEN_EXPIRE_MINUTES: ${ACCESS_TOKEN_EXPIRE_MINUTES}
      BACKEND_CORS_ORIGINS: ${BACKEND_CORS_ORIGINS}
    depends_on:
      - db
    networks:
      - voiceroom-network
    command: >
      sh -c "alembic upgrade head && 
             uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4"

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.prod
      args:
        VITE_API_URL: ${VITE_API_URL}
        VITE_WS_URL: ${VITE_WS_URL}
    restart: always
    networks:
      - voiceroom-network

  nginx:
    image: nginx:alpine
    restart: always
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf
      - ./nginx/ssl:/etc/nginx/ssl
    depends_on:
      - backend
      - frontend
    networks:
      - voiceroom-network

volumes:
  postgres_data:

networks:
  voiceroom-network:
    driver: bridge
```

### Frontend Production Dockerfile

Create `frontend/Dockerfile.prod`:

```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ARG VITE_API_URL
ARG VITE_WS_URL
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_WS_URL=$VITE_WS_URL

RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Nginx Configuration

Create `nginx/nginx.conf`:

```nginx
upstream backend {
    server backend:8000;
}

upstream frontend {
    server frontend:80;
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

# Frontend
server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;

    location / {
        proxy_pass http://frontend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# Backend API
server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    ssl_certificate /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;

    # API endpoints
    location /api {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # WebSocket endpoint
    location /ws {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 86400;
    }
}
```

### SSL Certificate (Let's Encrypt)

```bash
# Install certbot
sudo apt-get update
sudo apt-get install certbot

# Generate certificate
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com

# Copy certificates
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem nginx/ssl/
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem nginx/ssl/

# Auto-renewal
sudo crontab -e
# Add: 0 3 * * * certbot renew --quiet --post-hook "docker-compose restart nginx"
```

### Deploy to Production

```bash
# On your server
git clone <repository-url>
cd voice-room-app

# Setup environment
cp .env.example .env
nano .env  # Edit with production values

# Create SSL directory
mkdir -p nginx/ssl

# Copy SSL certificates (if not using Let's Encrypt auto)
cp /path/to/fullchain.pem nginx/ssl/
cp /path/to/privkey.pem nginx/ssl/

# Start services
docker-compose -f docker-compose.prod.yml up -d --build

# Check logs
docker-compose -f docker-compose.prod.yml logs -f

# Check status
docker-compose -f docker-compose.prod.yml ps
```

### Database Backup

```bash
# Backup
docker-compose exec db pg_dump -U $POSTGRES_USER $POSTGRES_DB > backup_$(date +%Y%m%d).sql

# Restore
cat backup_20240101.sql | docker-compose exec -T db psql -U $POSTGRES_USER $POSTGRES_DB

# Automated daily backups
crontab -e
# Add: 0 2 * * * cd /path/to/app && docker-compose exec db pg_dump -U $POSTGRES_USER $POSTGRES_DB > backups/backup_$(date +\%Y\%m\%d).sql
```

## Cloud Platform Deployment

### AWS Deployment

#### Using EC2 + RDS

1. **Create RDS PostgreSQL instance**
2. **Launch EC2 instance** (t3.medium or larger)
3. **Configure Security Groups**:
   - Allow ports 80, 443 (HTTP/HTTPS)
   - Allow port 5432 from EC2 to RDS
4. **Install Docker** on EC2
5. **Deploy application** as described above
6. **Configure Route53** for DNS

#### Using ECS (Fargate)

Create `ecs-task-definition.json` and deploy using AWS CLI or console.

### Google Cloud Platform

#### Using Cloud Run

```bash
# Build and push images
gcloud builds submit --tag gcr.io/PROJECT_ID/voiceroom-backend backend/
gcloud builds submit --tag gcr.io/PROJECT_ID/voiceroom-frontend frontend/

# Deploy backend
gcloud run deploy voiceroom-backend \
  --image gcr.io/PROJECT_ID/voiceroom-backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated

# Deploy frontend
gcloud run deploy voiceroom-frontend \
  --image gcr.io/PROJECT_ID/voiceroom-frontend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### DigitalOcean

#### Using App Platform

1. Connect GitHub repository
2. Configure components:
   - Backend: Python/Dockerfile
   - Frontend: Node/Dockerfile
   - Database: Managed PostgreSQL
3. Set environment variables
4. Deploy

### Heroku

```bash
# Install Heroku CLI
# Login
heroku login

# Create app
heroku create voiceroom-app

# Add PostgreSQL
heroku addons:create heroku-postgresql:hobby-dev

# Set buildpacks
heroku buildpacks:add heroku/python
heroku buildpacks:add heroku/nodejs

# Configure environment
heroku config:set SECRET_KEY=<your-secret>

# Deploy
git push heroku main
```

## Monitoring & Maintenance

### Health Checks

```bash
# Backend health
curl https://api.yourdomain.com/health

# Database connection
docker-compose exec db psql -U $POSTGRES_USER -d $POSTGRES_DB -c "SELECT 1"
```

### Log Management

```bash
# View all logs
docker-compose logs

# Follow specific service
docker-compose logs -f backend

# View last 100 lines
docker-compose logs --tail=100

# Export logs
docker-compose logs > logs_$(date +%Y%m%d).txt
```

### Performance Monitoring

Install monitoring tools:
- Prometheus + Grafana for metrics
- Sentry for error tracking
- ELK stack for log aggregation

### Scaling

#### Horizontal Scaling

For multiple backend instances, add Redis:

```yaml
redis:
  image: redis:alpine
  restart: always
  networks:
    - voiceroom-network

backend:
  environment:
    REDIS_URL: redis://redis:6379
  deploy:
    replicas: 3
```

Update connection manager to use Redis pub/sub.

#### Database Scaling

- Enable read replicas
- Implement connection pooling (already done)
- Add caching layer (Redis)

## Security Hardening

### Firewall Configuration

```bash
# Ubuntu/Debian with ufw
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### Rate Limiting

Add to nginx configuration:

```nginx
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;

location /api {
    limit_req zone=api burst=20 nodelay;
    proxy_pass http://backend;
}
```

### Security Headers

```nginx
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "no-referrer-when-downgrade" always;
add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
```

## Troubleshooting

### Backend won't start
```bash
# Check logs
docker-compose logs backend

# Check database connection
docker-compose exec backend python -c "from app.db.session import engine; print(engine.execute('SELECT 1').scalar())"

# Recreate container
docker-compose up -d --force-recreate backend
```

### Frontend can't connect to backend
1. Check CORS settings in backend
2. Verify VITE_API_URL and VITE_WS_URL
3. Check network connectivity
4. Verify SSL certificates

### WebSocket connection fails
1. Ensure nginx proxy_pass is configured
2. Check WebSocket headers in nginx config
3. Verify no firewall blocking
4. Test with `wscat -c wss://api.yourdomain.com/ws?token=<jwt-token>`

### Database migration fails
```bash
# Check current version
docker-compose exec backend alembic current

# Reset database (DANGER: deletes all data)
docker-compose down -v
docker-compose up -d

# Manual migration
docker-compose exec backend alembic upgrade head
```

## Updates & Maintenance

### Update Application

```bash
# Pull latest code
git pull

# Rebuild containers
docker-compose down
docker-compose up -d --build

# Run migrations
docker-compose exec backend alembic upgrade head
```

### Database Migrations

```bash
# Create new migration
docker-compose exec backend alembic revision --autogenerate -m "description"

# Apply migration
docker-compose exec backend alembic upgrade head

# Rollback
docker-compose exec backend alembic downgrade -1
```

## Cost Estimation (Monthly)

### Small Deployment (< 100 users)
- **DigitalOcean**: $40-60
  - App Platform: $12-24 (containers)
  - Managed DB: $15 (basic)
  - Domain: $12/year
  
- **AWS**: $50-80
  - EC2 t3.small: $15
  - RDS db.t3.micro: $15
  - ALB: $16
  - Data transfer: $5-15

### Medium Deployment (< 1000 users)
- **AWS**: $150-250
  - EC2 t3.medium: $30
  - RDS db.t3.small: $30
  - ALB: $16
  - Redis: $15
  - TURN server: $30
  - Data transfer: $30-100

### Large Deployment (< 10000 users)
- **AWS**: $500-1000+
  - Multiple EC2 instances
  - RDS with replicas
  - Redis cluster
  - CloudFront CDN
  - Dedicated TURN servers
  - Data transfer costs

## Support & Resources

- GitHub Issues: <repository-url>/issues
- Documentation: See README.md
- API Docs: https://api.yourdomain.com/docs
