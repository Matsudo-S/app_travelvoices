import { readFileSync } from "fs";
import { join } from "path";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// LINE内ブラウザ等で横スライドしないための回帰テスト
describe("horizontal overflow guards", () => {
  it("html/bodyにoverflow-x: clipがある", () => {
    const css = read("app/styles/css/global.css");
    expect(css).toMatch(/html,\s*body\s*\{[^}]*overflow-x:\s*clip/);
  });

  it("nowrapのコンセプト見出しが画面幅に収まる上限を持つ", () => {
    expect(read("app/components/ui/mv/mv.module.css")).toContain(
      "calc((100vw - 48px) / 9.5)"
    );
    expect(read("app/home.module.css")).toContain(
      "calc((100vw - 52px) / 9.5)"
    );
    expect(
      read("app/components/layout/footer/footer.module.css")
    ).toContain("calc((100vw - 40px) / 17.8)");
  });

  it("全画面要素が100vwではなく100%を使う", () => {
    expect(
      read("app/components/ui/fv-animation/fv-animation.module.css")
    ).not.toContain("100vw");
    expect(read("app/components/ui/drawer/drawer.module.css")).not.toContain(
      "100vw"
    );
  });

  it("トップのグリッドはminmax(0, 1fr)で内容に押し広げられない", () => {
    const css = read("app/home.module.css");
    expect(css).not.toMatch(/grid-template-columns: repeat\(\d, 1fr\)/);
  });
});
