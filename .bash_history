ls
bash scripts/setup-iam-role.sh cms-voice-trainer-role i-0abc123def456789
cd cms-voice-trainer
ls
bash scripts/setup-iam-role.sh cms-voice-trainer-role i-0abc123def456789
bash scripts/setup-iam-role.sh cms-voice-trainer-role
sudo bash scripts/setup-ec2.sh
sudo nano /opt/cms-voice-trainer/.env
sudo systemctl start cms-voice-trainer
sudo bash scripts/setup-ec2.sh
sudo systemctl start cms-voice-trainer
sudo bash scripts/setup-ssl-nginx.s
cd cms-voice-trainer-nginx
ls
cd ..
ls
cd cms-voice-trainer
sudo bash scripts/setup-ssl-nginx.sh
cd ..
ls
cd cms-voice-trainer-nginx
sudo bash scripts/setup-ssl-nginx.sh
ls
cd cms-voice-trainer
ls
cd scripts
ls
cd ..
nano server.js
cd src
ls
cat main.jsx
cat App.jsx
ls
cd ..
ls
cat vite.config.js
cd ..
ls
cd cms-voice-trainer
ls
rmdir cms-voice-trainer
rm -rf cms-voice-trainer
ls
cd cms-voice-trainer-nginx
sudo bash scripts/setup-ssl-nginx.sh
sudo yum install -y ffmpeg
cd ..
sudo yum install -y ffmpeg
ls
cd cms-voice-trainer
cms-voice-trainer
sudo yum install -y ffmpeg
cd cms-voice-trainer
ls
sudo nano .env
sudo bash scripts/setup-ec2.sh
sudo nano /opt/cms-voice-trainer/.env
pip install faster-whisper
pip install faster-whisper install faster-whisper
pip3 install faster-whisper
sudo yum -y install python-pip
pip3 install faster-whisper
pip install faster-whisper-server
pip3 install faster-whisper-server
ls
cd ..
ls
rm -rf cms-voice-trainer
ls
cd cms-voice-trainer
bash scripts/setup-iam-role.sh cms-voice-trainer-role
bash scripts/setup-iam-role.sh cms-voice-trainer-role i-066d24c34ebbcdabf
npm install
cp .env.example .env
cat .env
nano .env
npm run dev
ls
sudo systemctl start cms-voice-trainer
curl http://localhost:3000/api/health
ps -ef
ls
sudo nano /opt/cms-voice-trainer/.env
sudo systemctl start cms-voice-trainer
curl http://localhost:3000/api/health
cd cms-voice-trainer-nginx
sudo bash scripts/setup-ssl-nginx.sh
bash iam-setup-commands.sh
cd cms-voice-trainer
npm run dev
ls
cd cms-voice-trainer
ls
npm run dev
sudo bash scripts/setup-ec2.sh
sudo systemctl start cms-voice-trainer
cd ..
cd cms-voice-trainer-nginx
sudo bash scripts/setup-ssl-nginx.sh
sudo journalctl -u cms-voice-trainer -f
ls
cd cms-voice-trainer
ls
cd scripts
ls
cd ..
ls
nano server.js
nano vite.config.js
cd public
ls
cd ..
cd noe_modules
cd node_modules
ls
aws sts get-caller-identity --region eu-west-2
ls
rm -rf cms-voice-trainer
ls
cd cms-voice-trainer
npm install
cp .env.example .env
ls
cat .env
nano .env
sudo bash scripts/setup-ec2.sh
sudo systemctl start cms-voice-trainer
nano .env
ls
cd ..
ls
cd cms-voice-trainer-nginx
sudo bash scripts/setup-ssl-nginx.sh
ffmpeg -version
curl -s -o /tmp/test-audio.mp3 -w "HTTP %{http_code}, Size: %{size_download} bytes\n"   -X POST http://localhost:3000/api/speak   -H "Content-Type: application/json"   -d '{"text":"Hello, I am calling about my child maintenance case.","voiceId":"TX3LPaxmHKxFdv7VOQHJ"}'
curl -s -o /tmp/test.mp3 -w "\nHTTP: %{http_code}, Size: %{size_download} bytes\n"   -X POST http://localhost:3000/api/speak   -H "Content-Type: application/json"   -d '{"text":"Hello, testing voice output","voiceId":"TX3LPaxmHKxFdv7VOQHJ"}'
which ffmpeg && ffmpeg -version | head -1
sudo grep ELEVENLABS /opt/cms-voice-trainer/.env
ls
cd cms-voice-trainer
nano .env
sudo npm run build
sudo systemctl restart cms-voice-trainer
curl -s http://localhost:3000/api/health | python3 -m json.tool
sudo journalctl -u cms-voice-trainer -n 20
ls
nano .env
sudo systemctl stop cms-voice-trainer
sudo systemctl start cms-voice-trainer
sudo journalctl -u cms-voice-trainer -n 20
sudo grep EnvironmentFile /etc/systemd/system/cms-voice-trainer.service
# Should show: EnvironmentFile=/opt/cms-voice-trainer/.env
nano /opt/cms-voice-trainer/.env
sudo nano /opt/cms-voice-trainer/.env
sudo systemctl stop cms-voice-trainer
sudo systemctl start cms-voice-trainer
sudo journalctl -u cms-voice-trainer -n 20
sudo nano /opt/cms-voice-trainer/.env
sudo systemctl restart cms-voice-trainer
curl -s -o /tmp/test.mp3 -w "HTTP: %{http_code}, Size: %{size_download} bytes\n" \ -X POST http://localhost:3000/api/speak \ -H "Content-Type: application/json" \ -d '{"text":"Hello, testing voice.","voiceId":"oW8bn5YtBB89X2nJ0DT9"}'
sudo sed -i "s|const voice = voiceId || DEFAULT_VOICES.male_british;|const voice = DEFAULT_VOICES[voiceId] || voiceId || DEFAULT_VOICES.male_british; console.log('[TTS] Resolved: ' + voiceId + ' → ' + voice);|" /opt/cms-voice-trainer/server.js
sudo nano /opt/cms-voice-trainer/server.js
sudo systemctl restart cms-voice-trainer
sudo nano /opt/cms-voice-trainer/.env
ls
rm -rf cms-voice-trainer
ls 
rm -rf cms-voice-trainer
sudo systemctl stop cms-voice-trainer
rm -rf cms-voice-trainer
sudo nano /opt/cms-voice-trainer/.env
sudo systemctl start cms-voice-trainer
sudo nano /opt/cms-voice-trainer/server.js
sudo systemctl start cms-voice-trainer
sudo systemctl stop cms-voice-trainer
sudo systemctl start cms-voice-trainer
sudo nano /opt/cms-voice-trainer/server.js
sudo journalctl -u cms-voice-trainer -n 30 | head -20
ls
cd cms-voice-trainer
ls
sudo nano server.js
cd scripts
ls
cd ..
ls
cd src
ls
sudo nano App.jsx
sudo npm run build
sudo systemctl restart cms-voice-trainer
sudo systemctl stop cms-voice-trainer
sudo npm run build
ls
cd ..
sudo npm run build
sudo npm install
sudo npx vite build
sudo systemctl restart cms-voice-trainer
cd /home/ec2-user
tar -xzf cms-voice-trainer.tar.gz
tar -xzf cms-voice-trainer.tar
ls
tar -xzf cms-voice-trainer-8.tar
tar -xzf cms-voice-trainer-8.tar.gz
tar -xzf cms-voice-trainer-8.tar
App.jsx /opt/cms-voice-trainer/src/App.jsx
ls
sudo cp App.jsx /opt/cms-voice-trainer/src/App.jsx
cd /opt/cms-voice-trainer
sudo npm install --include=dev
sudo npx vite build
sudo npm prune --production
sudo systemctl restart cms-voice-trainer
ls
ls -ltr
sudo cp App.jsx /opt/cms-voice-trainer/src/App.jsx
cd /opt/cms-voice-trainer
sudo npm install --include=dev && sudo npx vite build && sudo npm prune --production
sudo systemctl restart cms-voice-trainer
sudo systemctl start cms-voice-trainer
curl http://localhost:3000/api/health
cd cms-voice-trainer-nginx
sudo bash scripts/setup-ssl-nginx.sh
ls
cd /
ls
exit
ls
rm cms-voice-trainer-8.tar
rm -rf cms-voice-trainer
ls
npm run dev
ls
cd cms-voice-trainer
npm run dev
npm install
sudo systemctl restart cms-voice-trainer
ls
rm -rf cms-voice-trainer
ls
sudo rm -rf cms-voice-trainer
ls
npm install
cd cms-voice-trainer
npm install
nano .env
cp .env.example .env
nano .env
ls
npm run dev
sudo bash scripts/setup-ec2.sh
sudo nano /opt/cms-voice-trainer/.env
sudo systemctl start cms-voice-trainer
cd ..
cd cms-voice-trainer-nginx
sudo bash scripts/setup-ssl-nginx.sh
cd ..
ls
cd cms-voice-trainer
ls
sudo nano /opt/cms-voice-trainer/.env
sudo systemctl start cms-voice-trainer
sudo systemctl stop cms-voice-trainer
sudo systemctl start cms-voice-trainer
sudo npm install -g wscat
wscat -c ws://localhost:3000/ws/voice
ls
cd cms-voice-trainer
ls
sudo nano /opt/cms-voice-trainer/.env
sudo systemctl stop cms-voice-trainer
sudo systemctl start cms-voice-trainer
aws bedrock list-foundation-model-agreement-offers   --model-id amazon.nova-sonic-v1:0   --region us-east-1 2>&1 || echo "Model not available in this region"
aws bedrock list-foundation-model-agreement-offers   --model-id amazon.nova-sonic-v1:0   --region us-east-1 2>&1 || echo "Model not available in this region"
aws bedrock list-foundation-models   --region us-east-1   --query "modelSummaries[?contains(modelId,'sonic')].[modelId,providerName,modelLifecycle.status]"   --output table
aws bedrock list-foundation-models   --region us-east-1   --by-provider amazon   --query "modelSummaries[*].[modelId]"   --output table | grep -i sonic
sudo nano /opt/cms-voice-trainer/.env
cd /opt/cms-voice-trainer
sudo npm install @aws-sdk/client-bedrock-runtime@latest
node -e "const{InvokeModelWithBidirectionalStreamCommand}=require('@aws-sdk/client-bedrock-runtime');console.log('BidirectionalStream:',sudo npm install @aws-sdk/client-bedrock-runtime@latestInvokeModelWithBidirectionalStreamCommand?'AVAILABLE':'MISSING')"
sudo systemctl restart cms-voice-trainer
curl -s http://localhost:3000/api/health | python3 -m json.tool
sudo journalctl -u cms-voice-trainer -f
ls
ls -ltr
ls -latr
git --version
sudo yum install git -y
git config --global user.name "SKS"
git config --global user.email "sksorde@gmail.com"
ls
git init
git add .
git commit -m "sks:Initial Commit"
git branch -M main
git remote -v
git remote add origin https://github.com/sksorde/cms-voice-trainer.git
git push -u origin main
git pull origin main --allow-unrelated-histories
git push -u origin main
git pull
git pull origin main
git pull origin main --allow-unrelated-histories --no-rebase
git push -u origin main
exit
ls
sudo nano /opt/cms-voice-trainer/server.js
sudo systemctl restart cms-voice-trainer
sudo journalctl -u cms-voice-trainer -f
cd cms-voice-trainer-nginx
sudo bash scripts/setup-ssl-nginx.sh
cd /opt/cms-voice-trainer
sudo npm install --include=dev && sudo npx vite build && sudo npm prune --production
sudo systemctl restart cms-voice-trainer
ls -ltr
sudo cp App.jsx /opt/cms-voice-trainer/src/App.jsx
sudo cp server.js /opt/cms-voice-trainer/server.js
cd /opt/cms-voice-trainer
sudo npm install --include=dev && sudo npx vite build && sudo npm prune --production
sudo systemctl restart cms-voice-trainer
ls
cd cms-voice-trainer-nginx
sudo bash scripts/setup-ssl-nginx.sh
ls
cd cms-voice-trainer
ls
cd src
ls
cd ..
ls
cd ..
sudo systemctl restart cms-voice-trainer
cd cms-voice-trainer-nginx
ls
cd scripts
ls
cd ..
cdll
cd ..
cd cms-voice-trainer
ls
