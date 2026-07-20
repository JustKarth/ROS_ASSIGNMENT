import csv
from datetime import datetime
import rclpy
from rclpy.node import Node
from std_msgs.msg import Float32
from gui_interface.topics import TOPIC_SENSOR_TEMPERATURE

class TemperatureRecorder(Node):
    def __init__(self):
        super().__init__('temperature_recorder')

        self.subscription = self.create_subscription(Float32, TOPIC_SENSOR_TEMPERATURE, self.listener_callback, 10)
        self.csv_file = open('temperature_log.csv', 'a', newline='')
        self.csv_writer = csv.writer(self.csv_file)

        if self.csv_file.tell()==0:
            self.csv_writer.writerow(['timestamp', 'temperature'])
        
        self.get_logger().info('Temperature recorder started')
    
    def listener_callback(self, msg):
        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        temperature = msg.data

        self.csv_writer.writerow([timestamp, temperature])
        self.csv_file.flush()

        self.get_logger().info(
            f'Saved: {timestamp}, {temperature:.2f} °C'
        )
    
    def destroy_node(self):
        self.csv_file.close()
        super().destroy_node()

def main(args=None):
    rclpy.init(args=args)
    node = TemperatureRecorder()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()