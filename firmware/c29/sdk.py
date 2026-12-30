"""Apply to dedicated SDK checkout only. Refuse changes to other versions."""
from pathlib import Path
import subprocess
root=Path('/opt/matter')
chip=root/'connectedhomeip/connectedhomeip'
for repo,rev in [(root,'0524ffeaa8918b1e040f24c0d6280b61b2c6ff7b'),(chip,'a6892983d6d761a9a787f2e11177a85d28bd1022')]:
 assert subprocess.check_output(['git','-C',repo,'rev-parse','HEAD']).decode().strip()==rev
for p,ns in [(chip/'src/controller/ExampleOperationalCredentialsIssuer.cpp',''),(root/'components/esp_matter_controller/core/esp_matter_controller_client.cpp','chip::')]:
 s=p.read_text()
 if 'veetr_fabric_ipk' in s:continue
 src='chip::GroupTesting::DefaultIpkValue::GetDefaultIpk()'
 assert s.count(src)==1
 if ns:
  i=s.index('    ESP_RETURN_ON_FALSE(chip::GroupTesting::InitData(')
  j=s.index('    chip::ByteSpan default_ipk',i)
  s=s[:i]+s[j:]
 s=s.replace(src,ns+'ByteSpan(veetr_fabric_ipk(), 16)')
 p.write_text('extern "C" const unsigned char *veetr_fabric_ipk();\n'+s)

# These decoders only format diagnostic logs after validation. Keep application
# callbacks, status checks, transport, attestation and signature checks intact.
import re
for kind in ('read','subscribe'):
 p=root/f'components/esp_matter_controller/commands/esp_matter_controller_{kind}_command.cpp'
 s=p.read_text()
 if '// Veetr: skip diagnostic decode' in s:continue
 s,n=re.subn(r'(?:    chip::TLV::TLVReader log_data;\n    log_data.Init\(\*data\);\n)?    error = DataModelLogger::Log(?:Attribute|Event)\([^;]+;\n    if \(CHIP_NO_ERROR != error\) \{\n        ESP_LOGE\(TAG, "Response Failure: Can not decode Data"\);\n    }', '    // Veetr: skip diagnostic decode',s)
 assert n==2,(p,n)
 p.write_text(s)
