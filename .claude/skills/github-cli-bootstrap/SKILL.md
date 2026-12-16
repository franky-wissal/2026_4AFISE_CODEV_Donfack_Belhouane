---
name: github-cli-bootstrap
description: Installe GitHub CLI (gh) sur Windows sans droits administrateur et l'authentifie par le navigateur, sans jamais afficher de token. À utiliser quand gh est absent, non reconnu ou non connecté.
---

# Skill : GitHub CLI Bootstrap

**Objectif :** Installer GitHub CLI (`gh`) sur Windows sans droits admin, s'authentifier, et préparer un dépôt GitHub pour création et push.

## Prérequis
- Windows (PowerShell)
- Aucun droit d'administrateur requis

## Étapes

### 1. Vérifier les outils existants
```powershell
Get-Command git, gh -ErrorAction SilentlyContinue
```

### 2. Installer `gh` (si absent)
Télécharger le ZIP portable officiel depuis la dernière release GitHub CLI :
```powershell
$release = Invoke-RestMethod -Uri 'https://api.github.com/repos/cli/cli/releases/latest'
$asset = $release.assets | Where-Object { $_.name -like '*windows_amd64.zip' } | Select-Object -First 1
$zip = Join-Path $env:TEMP $asset.name
$install = Join-Path $env:LOCALAPPDATA 'GitHubCLI'
Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $zip
New-Item -ItemType Directory -Force $install | Out-Null
Expand-Archive -Path $zip -DestinationPath $install -Force
Remove-Item $zip -Force
```

Ajouter le dossier `bin` de `gh` au PATH utilisateur et vérifier :
```powershell
$gh = Get-ChildItem $install -Filter gh.exe -Recurse | Select-Object -First 1
$bin = $gh.Directory.FullName
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if (($userPath -split ';') -notcontains $bin) {
  [Environment]::SetEnvironmentVariable('Path', (($userPath.TrimEnd(';') + ';' + $bin).Trim(';')), 'User')
}
& $gh.FullName --version
```

### 3. S'authentifier (flow navigateur, jamais de token dans le chat)
```powershell
& $gh.FullName auth login --hostname github.com --git-protocol https --web
& $gh.FullName auth status
```

### 4. Créer et pousser le dépôt
```powershell
$git = 'C:\Program Files\Git\cmd\git.exe'
& $git init
& $git add .
& $git commit -m 'Initial commit'
& $gh.FullName repo create OWNER/REPOSITORY --private --source=. --remote=origin --push
```

### 5. Créer la branche d'intégration `develop`
```powershell
& $git switch -c develop
& $git push -u origin develop
```

## Sécurité
- Ne jamais demander ni afficher un Personal Access Token dans le chat.
- Utiliser exclusivement `gh auth login --web`.