"""Select existing, verified index tier only outside 120m and <0.5px projected error."""
from pathlib import Path
import sys
p=Path(sys.argv[1])/'src/hybridProfile.ts';s=p.read_text()
a="if(id===1375034135)return [175,215,300];";assert s.count(a)==1;s=s.replace(a,"if(id===1375034135)return [120,215,300];")
a="while(desired>0&&errorM[desired-1]*focal/Math.max(d,1)>HYBRID_POLICY.maxProjectedErrorPX)desired--;";assert s.count(a)==1;s=s.replace(a,"const projectedCap=id===1375034135?0.5:HYBRID_POLICY.maxProjectedErrorPX;\n while(desired>0&&errorM[desired-1]*focal/Math.max(d,1)>projectedCap)desired--;")
p.write_text(s)
