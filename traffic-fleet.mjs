// Dimensions in metres followed by the windscreen and rear glass stations as length fractions.
export const fleet = {
 coupe:[4.43,1.86,1.29,.87,-.12,.12,.367],
 hatch:[3.91,1.74,1.52,.96,-.18,.32,.45],
 wagon:[4.67,1.82,1.56,.96,-.17,.37,.455],
 pickup:[5.12,1.94,1.83,1.10,-.19,.105,.13],
 sedan:[4.30,1.72,1.44,.93,-.17,.19,.34],
 van:[4.90,1.85,1.89,1.02,-.26,.41,.46],
 kei:[3.39,1.48,1.78,.99,-.24,.42,.47],
 suv:[4.30,1.72,1.66,1.02,-.17,.32,.44],
 truck:[4.90,1.85,2.12,1.04,-.43,-.20,-.17]
};

const street=['truck','hatch','suv','sedan','pickup','van','kei','wagon','coupe','sedan','van','hatch','suv','kei','sedan'];
const grid=['coupe','truck','wagon','sedan','van','kei','suv','pickup','hatch'];
export function trafficBody(index,racing=false){
 const pool=racing?grid:street,model=pool[index%pool.length];
 const [length,width]=fleet[model];
 return {model,length,width};
}
