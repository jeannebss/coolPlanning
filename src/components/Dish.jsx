// The dish: her photo, or a plate drawn on a checked cloth
export function Dish({ recipe, height }) {
    if (recipe.photo) return <span style={{ display:"block", height, background:`center / cover no-repeat url("${recipe.photo}")` }} />;
    return (
        <span aria-hidden="true" style={{ height, display:"grid", placeItems:"center", backgroundColor:"#f9dcd6", backgroundImage:"repeating-linear-gradient(0deg,rgba(190,70,100,0.17) 0 16px,transparent 16px 32px),repeating-linear-gradient(90deg,rgba(190,70,100,0.17) 0 16px,transparent 16px 32px)" }}>
            <span style={{ width:height * 0.74, height:height * 0.74, borderRadius:"50%", display:"grid", placeItems:"center", fontSize:height * 0.34, background:"radial-gradient(circle,#fff 0 58%,#f1dfd8 59% 61%,#fffaf6 62%)", boxShadow:"0 10px 18px -8px rgba(90,20,40,0.45)" }}>{recipe.emoji || "🍽️"}</span>
        </span>
    );
}
