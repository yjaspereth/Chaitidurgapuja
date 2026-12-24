import Foundation; import Vision; import CoreImage; import ImageIO; import UniformTypeIdentifiers
let u=URL(fileURLWithPath:"src.jpg"), h=VNImageRequestHandler(url:u), r=VNGenerateForegroundInstanceMaskRequest()
try h.perform([r]); guard let o=r.results?.first else { print("no subject"); exit(0) }
print("instances",o.allInstances.count); let c=CIContext()
for i in o.allInstances { let m=try o.generateScaledMaskForImage(forInstances:IndexSet(integer:i),from:h); try c.writePNGRepresentation(of:CIImage(cvPixelBuffer:m),to:URL(fileURLWithPath:"m\(i).png"),format:.L8,colorSpace:CGColorSpace(name:CGColorSpace.linearGray)!) }
