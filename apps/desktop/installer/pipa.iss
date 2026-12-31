; The Windows installer. scripts\build.ps1 -Release calls it with:
;   Version  the version in apps\desktop\package.json
;   Source   the folder with the packaged Pipa.exe
; It installs for the current user only, so it never asks for an administrator, and
; automatic updates can write to the folder.
#define Id "{A2C6E0B4-6B0D-4E53-9C1B-5B0F0D3E7A91}"

[Setup]
AppId={{#Id}
AppName=Pipa
AppVersion={#Version}
AppVerName=Pipa {#Version}
AppPublisher=Antonio B. Silva
AppPublisherURL=https://github.com/Antonio-B-Silva/Pipa
AppSupportURL=https://github.com/Antonio-B-Silva/Pipa/issues
AppUpdatesURL=https://github.com/Antonio-B-Silva/Pipa/releases
VersionInfoVersion={#Version}
DefaultDirName={autopf}\Pipa
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
DisableProgramGroupPage=yes
DisableWelcomePage=no
LicenseFile=..\..\..\LICENSE
SetupIconFile=..\..\..\packages\brand\pipa.ico
UninstallDisplayIcon={app}\app\Pipa.exe
UninstallDisplayName=Pipa
WizardStyle=modern
WizardImageFile=side.bmp
WizardSmallImageFile=corner.bmp
OutputBaseFilename=Pipa-Setup
Compression=lzma2/max
SolidCompression=yes
; Pipa closes itself when asked: see CloseRunning.
CloseApplications=no

[Languages]
Name: "ptbr"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[CustomMessages]
ptbr.StillOpen=O Pipa ainda está aberto. Saia dele pelo ícone ao lado do relógio e tente de novo.
ptbr.EraseData=Apagar também o histórico, as regras e as TVs vinculadas?%n%nEscolha Não para encontrar tudo como estava se instalar o Pipa de novo.

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"

[InstallDelete]
; A file of an older version must not stay behind.
Type: filesandordirs; Name: "{app}\app"; Check: Installed
Type: filesandordirs; Name: "{app}\app.new"; Check: Installed
Type: filesandordirs; Name: "{app}\app.previous"; Check: Installed

[Files]
; In a folder of its own: an update swaps all of it, and the uninstaller stays out.
Source: "{#Source}\*"; DestDir: "{app}\app"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\Pipa"; Filename: "{app}\app\Pipa.exe"; AppUserModelID: "br.com.antoniobsilva.pipa"
Name: "{autodesktop}\Pipa"; Filename: "{app}\app\Pipa.exe"; AppUserModelID: "br.com.antoniobsilva.pipa"; Tasks: desktopicon

[Run]
Filename: "{app}\app\Pipa.exe"; Description: "{cm:LaunchProgram,Pipa}"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
; What an update left is not in the installer's list.
Type: filesandordirs; Name: "{app}\app"
Type: filesandordirs; Name: "{app}\app.new"
Type: filesandordirs; Name: "{app}\app.previous"

[Code]
const
  RunKey = 'Software\Microsoft\Windows\CurrentVersion\Run';
  RunName = 'br.com.antoniobsilva.pipa';

function Installed: Boolean;
begin
  Result := FileExists(ExpandConstant('{app}\app\Pipa.exe'));
end;

function Free(const Name: String): Boolean;
var
  Stream: TFileStream;
begin
  Result := not FileExists(Name);
  if Result then Exit;
  try
    Stream := TFileStream.Create(Name, fmOpenReadWrite or fmShareExclusive);
    Stream.Free;
    Result := True;
  except
  end;
end;

{ Asks the running Pipa to quit, and waits for it and the engine to let go. }
function CloseRunning: Boolean;
var
  Dir: String;
  Code, I: Integer;
begin
  Result := True;
  if not Installed then Exit;
  Dir := ExpandConstant('{app}\app\');
  if Free(Dir + 'Pipa.exe') and Free(Dir + 'resources\Engine.exe') then Exit;
  Exec(Dir + 'Pipa.exe', '--quit', '', SW_HIDE, ewWaitUntilTerminated, Code);
  for I := 1 to 60 do begin
    if Free(Dir + 'Pipa.exe') and Free(Dir + 'resources\Engine.exe') then Exit;
    Sleep(250);
  end;
  Result := False;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  if not CloseRunning then Result := CustomMessage('StillOpen');
end;

function InitializeUninstall: Boolean;
begin
  Result := CloseRunning;
  if not Result then SuppressibleMsgBox(CustomMessage('StillOpen'), mbError, MB_OK, IDOK);
end;

procedure CurUninstallStepChanged(Step: TUninstallStep);
var
  Command, Data: String;
begin
  if Step <> usPostUninstall then Exit;
  { "Open with Windows" is turned on inside Pipa. Another copy may be the one using it. }
  if RegQueryStringValue(HKCU, RunKey, RunName, Command) and (Pos(Lowercase(ExpandConstant('{app}\')), Lowercase(Command)) > 0) then
    RegDeleteValue(HKCU, RunKey, RunName);
  Data := ExpandConstant('{userappdata}\Pipa');
  if DirExists(Data) and (SuppressibleMsgBox(CustomMessage('EraseData'), mbConfirmation, MB_YESNO or MB_DEFBUTTON2, IDNO) = IDYES) then
    DelTree(Data, True, True, True);
end;
