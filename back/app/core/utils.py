import random

def create_dummy_skeleton_file(path: str, frames=30):
    """
    Создает валидный .skeleton файл по указанному пути.
    Используется как заглушка для видео-файлов.
    """
    with open(path, "w") as f:
        f.write(f"{frames}\n") 
        for _ in range(frames):
            f.write("1\n") # 1 person
            f.write("0 0 0 0 0 0 0 0 0 0\n") 
            f.write("25\n") # 25 joints
            for _ in range(25):
                x = random.uniform(-0.5, 0.5)
                y = random.uniform(-0.5, 0.5)
                z = random.uniform(2.0, 3.0)
                f.write(f"{x:.4f} {y:.4f} {z:.4f} 0.5 0 0 0\n")