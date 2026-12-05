"""Shared packing-only normalization. Does not draw new character anatomy."""
def class_outline_shade(colours):
    choices=[c for c in colours if 40<=sum(c)<=160 and c[2]>=c[0]*.8 and c[0]>c[1]*1.1]
    assert choices,'No existing dark-purple shade in selected palette'
    return min(choices,key=lambda c:(sum(c),c))

def clean_black_outer_edge(image,shade):
    result=image.copy();pixels=image.load();target=result.load();changed=[]
    for y in range(image.height):
        for x in range(image.width):
            p=pixels[x,y]
            if p!=(0,0,0,255):continue
            exterior=any(not (0<=nx<image.width and 0<=ny<image.height) or pixels[nx,ny][3]==0
                for nx,ny in [(x-1,y),(x+1,y),(x,y-1),(x,y+1),(x-1,y-1),(x+1,y-1),(x-1,y+1),(x+1,y+1)])
            if exterior:target[x,y]=(*shade,255);changed.append([x,y])
    return result,changed
