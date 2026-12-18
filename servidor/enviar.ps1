# Envia o servidor do Futevôlei para a máquina da Oracle (São Paulo) e reinicia ele.
# Uso, na pasta do projeto (onde ficam as pastas jogo, online e servidor):
#   powershell -ExecutionPolicy Bypass -File servidor\enviar.ps1
$chave = 'C:\oracle\chave.key'
$alvo  = 'ubuntu@132.226.252.59'
Set-Location (Split-Path $PSScriptRoot)   # pasta do projeto

Write-Host '1/3 Preparando a pasta na máquina...'
ssh -i $chave $alvo 'mkdir -p ~/futevolei/servidor'
if ($LASTEXITCODE -ne 0) { Write-Host 'Não consegui entrar na máquina. Confira a chave em C:\oracle\chave.key.'; exit 1 }

Write-Host '2/3 Enviando os arquivos...'
scp -i $chave servidor\servidor.js servidor\juiz.js servidor\package.json servidor\futevolei.service servidor\teste-nucleo.js servidor\teste-juiz.js "${alvo}:~/futevolei/servidor/"
scp -i $chave jogo\js\00-nucleo.js "${alvo}:~/futevolei/servidor/nucleo.js"
if ($LASTEXITCODE -ne 0) { Write-Host 'Falhou ao enviar os arquivos.'; exit 1 }

Write-Host '3/3 Instalando e reiniciando o servidor...'
ssh -i $chave $alvo 'cd ~/futevolei/servidor && npm install --omit=dev --no-audit --no-fund --loglevel=error && node teste-nucleo.js | tail -1 && node teste-juiz.js | tail -1 && sudo cp futevolei.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --quiet futevolei && sudo systemctl restart futevolei && sleep 1 && systemctl is-active futevolei'
if ($LASTEXITCODE -ne 0) { Write-Host 'Algo deu errado na instalação (veja a mensagem acima).'; exit 1 }

Write-Host ''
Write-Host 'Pronto! Servidor no ar: https://132-226-252-59.sslip.io'
