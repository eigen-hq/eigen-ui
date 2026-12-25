import "../src/base.css";
import "../src/theme/theme.svelte.js";
import "../src/keyboard/keyboard.js";
import { mount } from "svelte";
import Gallery from "./Gallery.svelte";

mount(Gallery, { target: document.getElementById("app")! });
